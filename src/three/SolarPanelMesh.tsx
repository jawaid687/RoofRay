import { shareColour, scaleStart } from '../utils/roofColors';
import React, { useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Building, PlacedPanel } from '../types';
import { useSolarStore } from '../store/useSolarStore';
import { panelPose } from './panelPose';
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
  getYieldShare,
  getWorstPanelKWh,
  getYieldOverlayMaterial,
  placeHoverCard,
} from './panelYieldView';
import { useLanguage } from '../i18n/useLanguage';
import { viewGesture } from './touchGesture';
import { inspectPanel } from './panelInspect';

type CalculatePosition = NonNullable<React.ComponentProps<typeof Html>['calculatePosition']>;
import { PanelDetails } from '../components/ui/PanelDetails';
import { panelDetailRows } from '../components/ui/panelDetailRows';
import { usePanelMove } from './usePanelMove';
import { canEditByHand } from '../store/uiMode';

interface SolarPanelMeshProps {
  panel: PlacedPanel;
  building: Building;
}

const ignoreRaycast = () => null;

export function SolarPanelMesh({ panel, building }: SolarPanelMeshProps) {
  const selectedPanelIds = useSolarStore((s) => s.selectedPanelIds);
  const setSelectedPanelIds = useSolarStore((s) => s.setSelectedPanelIds);
  const placementMode = useSolarStore((s) => s.placementMode);
  const latitude = useSolarStore((s) => s.location.latitude);
  const northOffsetDeg = useSolarStore((s) => s.location.northOffsetDeg || 0);

  // Per-panel yield overlay (visual only: reads the canonical kWh already stored on the panel)
  const yieldViewEnabled = usePanelYieldView((s) => s.enabled);
  const isHovered = usePanelYieldView((s) => s.hoveredPanelId === panel.id);
  const setHoveredPanelId = usePanelYieldView((s) => s.setHoveredPanelId);
  const bestKWh = useSolarStore((s) => getBestPanelKWh(s.placedPanels));
  const worstKWh = useSolarStore((s) => getWorstPanelKWh(s.placedPanels));
  const systemSavings = useSolarStore((s) => s.financialResult?.annualSavings ?? 0);
  const systemKWh = useSolarStore((s) => s.energyProfile?.annualGenerationKWh ?? 0);
  const currency = useSolarStore((s) => s.financialResult?.currency ?? s.currency);

  const isSelected = selectedPanelIds.includes(panel.id);
  const isLowExposure = panel.exposureScore < 0.60;

  const { feedback, startMove } = usePanelMove(panel, building);
  const { t } = useLanguage();
  const preview = feedback && feedback.kind !== 'cancelled' ? feedback.preview : null;
  const validation = preview?.validation;
  let moveMessage = '';
  if (feedback?.kind === 'cancelled') {
    moveMessage = t.manualLayout.moveCancelled;
  } else if (preview?.isOrigin) {
    moveMessage = t.manualLayout.moveOriginalSlot;
  } else if (feedback) {
    switch (validation?.rejectionReason) {
      case 'outside_setback': moveMessage = t.panelYield.ghostSetbackRule; break;
      case 'slope_edge': moveMessage = t.panelYield.ghostSlopeRule; break;
      case 'obstacle_collision': moveMessage = t.panelYield.ghostObstacleRule; break;
      case 'panel_collision': moveMessage = t.panelYield.ghostOverlapRule; break;
      default: moveMessage = validation?.isValid ? t.manualLayout.moveReady : t.panelYield.ghostBlocked;
    }
  }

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

  // Orientation shared with the yield model: flush on a slope, otherwise tilted toward the Equator
  // (South in the Northern Hemisphere, North in the Southern Hemisphere).
  const pose = panelPose(building, panel.localX, panel.localZ, latitude, northOffsetDeg);
  // Taller racking legs go under the raised (pole-side) edge, opposite the facing direction.
  const raisedEdgeZ = pose.raisedEdgeZ ?? 1;
  const target = preview && panelPose(building, preview.localX, preview.localZ, latitude, northOffsetDeg);
  const frameHeight = 0.04;

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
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

    startMove(e);
  };

  const handleTap = (e: any) => {
    // Outside select mode the tap belongs to the roof, which validates the placement
    if (!viewGesture.isTouch() || placementMode !== 'select') return;
    e.stopPropagation();
    if (viewGesture.wasTap()) inspectPanel(panel.id);
  };

  const renderedPanel = (
    <group
      position={[panel.localX, pose.height + 0.14, panel.localZ]}
      quaternion={pose.quaternion}
      onPointerDown={handlePointerDown}
      onClick={handleTap}
      onPointerOver={(e) => {
        if (viewGesture.isTouch()) return; // no hover on touch: it would leave a card stuck open
        if (yieldViewEnabled) {
          e.stopPropagation();
          setHoveredPanelId(panel.id);
        }
        if (placementMode === 'select') {
          e.stopPropagation();
          document.body.style.cursor = canEditByHand() ? 'grab' : 'pointer';
        }
      }}
      onPointerOut={() => {
        if (yieldViewEnabled && usePanelYieldView.getState().hoveredPanelId === panel.id) {
          setHoveredPanelId(null);
        }
        document.body.style.cursor = 'default';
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
          material={getYieldOverlayMaterial(
            shareColour(getYieldShare(panel.annualKWh, bestKWh), scaleStart([getYieldShare(worstKWh, bestKWh)])),
          )}
          renderOrder={2}
        >
          <boxGeometry args={[panel.width - 0.03, 0.002, panel.length - 0.03]} />
        </mesh>
      )}

      {/* Hover card: kWh/yr, shading loss and this panel's share of the system's annual savings */}
      {feedback && (
        <Html calculatePosition={placeHoverCardInViewport} style={{ pointerEvents: 'none' }} zIndexRange={[40, 30]}>
          <div ref={hoverCardRef} role="status" data-panel-move={feedback.kind}
            className="max-w-[220px] rounded-lg border border-slate-700 bg-slate-950/95 px-2.5 py-2 text-xs text-white shadow-xl font-sans">
            {moveMessage}
            {feedback.kind === 'moving' && !validation?.isValid && (
              <div className="mt-1 text-slate-300">{t.manualLayout.moveCancelHint}</div>
            )}
          </div>
        </Html>
      )}

      {yieldViewEnabled && isHovered && !feedback && (
        <Html
          position={[0, 0, 0]}
          calculatePosition={placeHoverCardInViewport}
          style={{ pointerEvents: 'none' }}
          zIndexRange={[40, 30]}
        >
          <div ref={hoverCardRef} className="min-w-[180px] whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-2 text-xs text-primary shadow-xl backdrop-blur-md font-sans">
            <div className="mb-1 font-semibold text-primary">{t.panelYield.cardTitle}</div>
            <PanelDetails rows={panelDetailRows(panel, t, { systemSavings, systemKWh, currency })} variant="hover" />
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

      {/* Structural Racking Stanchions / Feet (a panel on a slope lies on its rails) */}
      <group visible={pose.raisedEdgeZ !== null} position={[0, -0.08, 0]}>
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

  return (
    <>
      {renderedPanel}
      {feedback?.kind === 'moving' && feedback.preview && target && (
        <mesh
          position={[feedback.preview.localX, target.height + 0.06, feedback.preview.localZ]}
          quaternion={target.raisedEdgeZ === null ? target.quaternion : [0, 0, 0, 1]}
          renderOrder={3}
          raycast={ignoreRaycast}
        >
          <boxGeometry args={[panel.width, 0.002, panel.length]} />
          <meshBasicMaterial
            color={feedback.preview.isOrigin ? '#38bdf8' : feedback.preview.validation.isValid ? '#34d399' : '#fb7185'}
            transparent opacity={0.64} depthTest={false} depthWrite={false}
          />
        </mesh>
      )}
    </>
  );
}

export const SolarPanelMemo = React.memo(SolarPanelMesh);
