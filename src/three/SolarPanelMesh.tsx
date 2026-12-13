import React, { useState, useRef } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { PlacedPanel } from '../types';
import { useSolarStore } from '../store/useSolarStore';
import { getEquatorFacingAzimuthDeg, getPanelSceneQuaternion, getPanelFacingZSign } from '../simulation/panelOrientation';
import {
  getPvGlassMaterial,
  PANEL_FRAME_MATERIAL,
  PANEL_FRAME_SELECTED_MATERIAL,
  PANEL_FRAME_LOW_MATERIAL,
  RACKING_MATERIAL,
} from './visualAssets';
import {
  usePanelYieldView,
  getBestPanelKWh,
  getRelativeYield,
  getYieldOverlayMaterial,
  getPanelShadingLossPct,
  placeHoverCard,
} from './panelYieldView';
import { useLanguage } from '../i18n/useLanguage';
import { viewGesture } from './touchGesture';
import { inspectPanel } from './panelInspect';

type CalculatePosition = NonNullable<React.ComponentProps<typeof Html>['calculatePosition']>;
import { formatCurrency } from '../utils/currency';

interface SolarPanelMeshProps {
  panel: PlacedPanel;
  roofHeight: number;
  buildingPosition?: readonly [number, number, number];
}

const ignoreRaycast = () => null;

export function SolarPanelMesh({ panel, roofHeight, buildingPosition = [0, 0, 0] }: SolarPanelMeshProps) {
  const selectedPanelIds = useSolarStore((s) => s.selectedPanelIds);
  const setSelectedPanelIds = useSolarStore((s) => s.setSelectedPanelIds);
  const placementMode = useSolarStore((s) => s.placementMode);
  const movePanel = useSolarStore((s) => s.movePanel);
  const latitude = useSolarStore((s) => s.location.latitude);
  const northOffsetDeg = useSolarStore((s) => s.location.northOffsetDeg || 0);

  // Per-panel yield overlay (visual only: reads the canonical kWh already stored on the panel)
  const yieldViewEnabled = usePanelYieldView((s) => s.enabled);
  const isHovered = usePanelYieldView((s) => s.hoveredPanelId === panel.id);
  const setHoveredPanelId = usePanelYieldView((s) => s.setHoveredPanelId);
  const bestKWh = useSolarStore((s) => getBestPanelKWh(s.placedPanels));
  const systemSavings = useSolarStore((s) => s.financialResult?.annualSavings ?? 0);
  const systemKWh = useSolarStore((s) => s.energyProfile?.annualGenerationKWh ?? 0);
  const currency = useSolarStore((s) => s.financialResult?.currency ?? s.currency);

  const isSelected = selectedPanelIds.includes(panel.id);
  const isLowExposure = panel.exposureScore < 0.60;

  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState<[number, number] | null>(null);
  const { t } = useLanguage();
  const dragStartPos = useRef<[number, number]>([panel.localX, panel.localZ]);

  // Hover card is positioned in screen space and kept fully inside the 3D viewport.
  const hoverCardRef = useRef<HTMLDivElement>(null);
  const placeHoverCardInViewport: CalculatePosition = (el, camera, size) => {
    const p = new THREE.Vector3().setFromMatrixPosition(el.matrixWorld).project(camera);
    const anchor = { x: (p.x + 1) * size.width / 2, y: (1 - p.y) * size.height / 2 };
    const card = {
      width: hoverCardRef.current?.offsetWidth || 190,
      height: hoverCardRef.current?.offsetHeight || 86,
    };
    const { left, top } = placeHoverCard(anchor, card, size);
    return [left, top];
  };

  // Canonical orientation shared with the yield model: tilted toward the Equator
  // (South in the Northern Hemisphere, North in the Southern Hemisphere).
  const azimuthDeg = getEquatorFacingAzimuthDeg(latitude);
  const panelQuaternion = getPanelSceneQuaternion(panel.tiltDegrees, azimuthDeg, northOffsetDeg);
  // Taller racking legs go under the raised (pole-side) edge, opposite the facing direction.
  const raisedEdgeZ = -getPanelFacingZSign(panel.tiltDegrees, azimuthDeg, northOffsetDeg);
  const frameHeight = 0.04;

  const currentLocalX = dragOffset ? dragOffset[0] : panel.localX;
  const currentLocalZ = dragOffset ? dragOffset[1] : panel.localZ;

  const handlePointerDown = (e: any) => {
    // A finger that starts on a panel may be starting an orbit, so touch selects on tap instead
    if (placementMode !== 'select' || viewGesture.isTouch()) return;
    e.stopPropagation();

    // Multi-select with shift key or single select
    if (e.shiftKey) {
      if (isSelected) {
        setSelectedPanelIds(selectedPanelIds.filter((id) => id !== panel.id));
      } else {
        setSelectedPanelIds([...selectedPanelIds, panel.id]);
      }
    } else {
      if (!isSelected) {
        setSelectedPanelIds([panel.id]);
      }
    }

    setIsDragging(true);
    dragStartPos.current = [panel.localX, panel.localZ];
  };

  const handlePointerMove = (e: any) => {
    if (!isDragging || placementMode !== 'select') return;
    e.stopPropagation();

    const newX = e.point.x - buildingPosition[0];
    const newZ = e.point.z - buildingPosition[2];
    setDragOffset([newX, newZ]);
  };

  const handlePointerUp = (e: any) => {
    if (!isDragging) return;
    e.stopPropagation();
    setIsDragging(false);

    if (dragOffset) {
      const moved = movePanel(panel.id, dragOffset[0], dragOffset[1]);
      if (!moved) {
        // Snap back if invalid
        setDragOffset(null);
      } else {
        setDragOffset(null);
      }
    }
  };

  const handleTap = (e: any) => {
    // Outside select mode the tap belongs to the roof, which validates the placement
    if (!viewGesture.isTouch() || placementMode !== 'select') return;
    e.stopPropagation();
    if (viewGesture.wasTap()) inspectPanel(panel.id);
  };

  return (
    <group
      position={[currentLocalX, roofHeight + 0.14, currentLocalZ]}
      quaternion={panelQuaternion}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onClick={handleTap}
      onPointerOver={(e) => {
        if (viewGesture.isTouch()) return; // no hover on touch: it would leave a card stuck open
        if (yieldViewEnabled) {
          e.stopPropagation();
          setHoveredPanelId(panel.id);
        }
        if (placementMode === 'select') {
          e.stopPropagation();
          document.body.style.cursor = 'grab';
        }
      }}
      onPointerOut={() => {
        if (yieldViewEnabled && usePanelYieldView.getState().hoveredPanelId === panel.id) {
          setHoveredPanelId(null);
        }
        if (!isDragging) {
          document.body.style.cursor = 'default';
        }
      }}
    >
      {/* Photovoltaic glass with visible monocrystalline cell grid (visual only; same footprint as before) */}
      <mesh
        castShadow
        receiveShadow
        position={[0, frameHeight / 2 + 0.006, 0]}
        material={getPvGlassMaterial(panel.orientation, isLowExposure)}
      >
        <boxGeometry args={[panel.width - 0.03, 0.016, panel.length - 0.03]} />
      </mesh>

      {/* Anodized aluminium frame */}
      <mesh
        castShadow
        position={[0, 0, 0]}
        material={isSelected ? PANEL_FRAME_SELECTED_MATERIAL : isLowExposure ? PANEL_FRAME_LOW_MATERIAL : PANEL_FRAME_MATERIAL}
      >
        <boxGeometry args={[panel.width, frameHeight, panel.length]} />
      </mesh>

      {/* Mounting rails under the module, running along its X edge */}
      {[-0.3, 0.3].map((f) => (
        <mesh key={`rail-${f}`} position={[0, -frameHeight / 2 - 0.018, f * panel.length]} material={RACKING_MATERIAL} castShadow>
          <boxGeometry args={[panel.width + 0.08, 0.035, 0.045]} />
        </mesh>
      ))}

      {/* Yield colour wash over the glass: green = best panel on this roof, red = 20%+ below it */}
      {yieldViewEnabled && panel.annualKWh !== undefined && bestKWh > 0 && (
        <mesh
          position={[0, frameHeight / 2 + 0.016, 0]}
          material={getYieldOverlayMaterial(getRelativeYield(panel.annualKWh, bestKWh))}
          renderOrder={2}
        >
          <boxGeometry args={[panel.width - 0.03, 0.002, panel.length - 0.03]} />
        </mesh>
      )}

      {/* Hover card: kWh/yr, shading loss and this panel's share of the system's annual savings */}
      {yieldViewEnabled && isHovered && (
        <Html
          position={[0, 0, 0]}
          calculatePosition={placeHoverCardInViewport}
          style={{ pointerEvents: 'none' }}
          zIndexRange={[40, 30]}
        >
          <div ref={hoverCardRef} className="min-w-[180px] whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-2 text-xs text-primary shadow-xl backdrop-blur-md font-sans">
            <div className="mb-1 font-semibold text-primary">{t.panelYield.cardTitle}</div>
            <div className="flex justify-between gap-3">
              <span className="text-secondary">{t.panelYield.energy}</span>
              <span className="font-mono">{panel.annualKWh !== undefined ? `${Math.round(panel.annualKWh)} kWh/yr` : '—'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-secondary">{t.panelYield.shadingLoss}</span>
              <span className="font-mono">
                {(() => {
                  const loss = getPanelShadingLossPct(panel);
                  return loss === null ? '—' : `${loss.toFixed(1)}%`;
                })()}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-secondary">{t.panelYield.savingsShare}</span>
              <span className="font-mono">
                {panel.annualKWh !== undefined && systemKWh > 0
                  ? `${formatCurrency((systemSavings * panel.annualKWh) / systemKWh, currency)}/yr`
                  : '—'}
              </span>
            </div>
          </div>
        </Html>
      )}

      {/* Selected Indicator Outline / Border (PRD FR-7.4) */}
      {isSelected && (
        /* Never a hit target: three.js catches rays within 1m of a line, which would steal taps from neighbours */
        <lineSegments raycast={ignoreRaycast}>
          <edgesGeometry args={[new THREE.BoxGeometry(panel.width + 0.04, frameHeight + 0.02, panel.length + 0.04)]} />
          <lineBasicMaterial color="#38bdf8" linewidth={3} />
        </lineSegments>
      )}

      {/* Low Exposure Shading Indicator Warning */}
      {isLowExposure && !isSelected && (
        <lineSegments raycast={ignoreRaycast}>
          <edgesGeometry args={[new THREE.BoxGeometry(panel.width + 0.02, frameHeight + 0.01, panel.length + 0.02)]} />
          <lineBasicMaterial color="#f87171" linewidth={2} />
        </lineSegments>
      )}

      {/* Structural Racking Stanchions / Feet */}
      <group position={[0, -0.08, 0]}>
        {/* Back legs (raised edge) */}
        <mesh
          position={[-panel.width * 0.35, -0.03, raisedEdgeZ * panel.length * 0.35]}
          castShadow
          material={RACKING_MATERIAL}
        >
          <cylinderGeometry args={[0.02, 0.02, 0.16, 8]} />
        </mesh>
        <mesh
          position={[panel.width * 0.35, -0.03, raisedEdgeZ * panel.length * 0.35]}
          castShadow
          material={RACKING_MATERIAL}
        >
          <cylinderGeometry args={[0.02, 0.02, 0.16, 8]} />
        </mesh>

        {/* Front legs (lower edge) */}
        <mesh
          position={[-panel.width * 0.35, -0.06, -raisedEdgeZ * panel.length * 0.35]}
          castShadow
          material={RACKING_MATERIAL}
        >
          <cylinderGeometry args={[0.02, 0.02, 0.1, 8]} />
        </mesh>
        <mesh
          position={[panel.width * 0.35, -0.06, -raisedEdgeZ * panel.length * 0.35]}
          castShadow
          material={RACKING_MATERIAL}
        >
          <cylinderGeometry args={[0.02, 0.02, 0.1, 8]} />
        </mesh>
      </group>
    </group>
  );
}

export const SolarPanelMemo = React.memo(SolarPanelMesh);
