import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useSolarStore } from '../store/useSolarStore';
import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import { getEquatorFacingAzimuthDeg, getPanelSceneQuaternion } from '../simulation/panelOrientation';
import { Building, PanelType } from '../types';
import { viewGesture } from './touchGesture';

interface PanelGhostProps {
  building: Building;
  panelType: PanelType;
}

export function PanelGhost({ building, panelType }: PanelGhostProps) {
  const ghostPanel = useSolarStore((s) => s.ghostPanel);
  const placementMode = useSolarStore((s) => s.placementMode);
  const latitude = useSolarStore((s) => s.location.latitude);
  const northOffsetDeg = useSolarStore((s) => s.location.northOffsetDeg || 0);

  if (!ghostPanel || placementMode === 'select') {
    return null;
  }

  const {
    localX,
    localZ,
    orientation,
    isValid,
    exposureScore,
    annualKWh,
    isLitNow,
    rejectionReason,
    rejectionDetail,
  } = ghostPanel;

  const width = orientation === 'portrait' ? panelType.width : panelType.length;
  const length = orientation === 'portrait' ? panelType.length : panelType.width;
  const panelQuaternion = getPanelSceneQuaternion(
    SIMULATION_ASSUMPTIONS.installedPanelTiltDeg,
    getEquatorFacingAzimuthDeg(latitude),
    northOffsetDeg
  );

  // Color selection (PRD FR-7.2)
  let statusColor = '#ef4444'; // Red if invalid
  let borderColor = '#f87171';
  let badgeText = 'Invalid Placement';

  if (isValid) {
    if (exposureScore >= 0.8) {
      statusColor = '#10b981'; // Green >= 80%
      borderColor = '#34d399';
      badgeText = 'Excellent Exposure';
    } else if (exposureScore >= 0.6) {
      statusColor = '#f59e0b'; // Amber 60-80%
      borderColor = '#fbbf24';
      badgeText = 'Good Exposure';
    } else {
      statusColor = '#f87171'; // Red < 60%
      borderColor = '#fca5a5';
      badgeText = 'Low Exposure Warning';
    }
  }

  return (
    <group
      position={[localX, building.height + 0.16, localZ]}
      quaternion={panelQuaternion}
      raycast={() => null}
    >
      {/* Ghost Panel Translucent Surface - raycast disabled to let clicks pass through to roof hit plane */}
      <mesh raycast={() => null}>
        <boxGeometry args={[width, 0.03, length]} />
        <meshStandardMaterial
          color={statusColor}
          transparent
          opacity={isValid ? 0.65 : 0.75}
          roughness={0.2}
          metalness={0.3}
          depthWrite={false}
        />
      </mesh>

      {/* Wireframe Perimeter Highlight */}
      <lineSegments raycast={() => null}>
        <edgesGeometry args={[new THREE.BoxGeometry(width + 0.02, 0.04, length + 0.02)]} />
        <lineBasicMaterial color={borderColor} linewidth={2} />
      </lineSegments>

      {/* 3D Floating Tooltip safely offset above & north of panel so cursor & placement spot are never blocked (PRD FR-7.3) */}
      <Html
        position={[0, 0.85, -length / 2 - 0.45]}
        center
        distanceFactor={22}
        style={{
          pointerEvents: 'none',
          userSelect: 'none',
        }}
        className="pointer-events-none select-none z-30"
      >
        <div
          style={{ pointerEvents: 'none', userSelect: 'none' }}
          className="pointer-events-none select-none glass-panel px-3 py-1.5 rounded-xl text-slate-100 shadow-2xl border border-slate-700/80 backdrop-blur-md min-w-[190px] max-w-[220px] space-y-1 font-sans"
        >
          <div className="flex items-center justify-between gap-3 text-xs font-semibold border-b border-slate-700/60 pb-1 pointer-events-none select-none">
            <span style={{ color: borderColor }}>{badgeText}</span>
            <span className="font-mono text-xs text-slate-400 capitalize">
              {orientation}
            </span>
          </div>

          {isValid ? (
            <div className="space-y-0.5 text-xs font-mono pointer-events-none select-none">
              <div className="flex justify-between items-center text-slate-300">
                <span>Annual Exposure:</span>
                <span className="font-bold font-sans" style={{ color: borderColor }}>
                  {Math.round(exposureScore * 100)}%
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Annual Yield:</span>
                <span className="font-bold text-sky-300 font-sans">
                  {annualKWh !== undefined ? `~${annualKWh}` : '—'} kWh/yr
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Sunlight Now:</span>
                <span
                  className={`text-xs font-sans font-semibold px-1 rounded ${
                    isLitNow
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-red-500/20 text-red-300 border border-red-500/30'
                  }`}
                >
                  {isLitNow ? 'Lit by Sun' : 'In Shadow'}
                </span>
              </div>
              <div className="text-xs text-slate-400 text-center pt-0.5 font-sans border-t border-slate-800">
                {viewGesture.isTouch() ? 'Tap to place' : 'Click to place • Q / E rotate'}
              </div>
            </div>
          ) : (
            <div className="space-y-0.5 text-xs pointer-events-none select-none">
              <div className="text-red-400 font-medium">
                {rejectionDetail || 'Placement blocked at this spot.'}
              </div>
              <div className="text-xs text-slate-400 font-mono">
                {rejectionReason === 'outside_setback'
                  ? 'Keep panels ≥ 0.8m from perimeter.'
                  : rejectionReason === 'obstacle_collision'
                  ? 'Maintain ≥ 0.5m obstacle buffer.'
                  : 'Overlaps existing solar panel.'}
              </div>
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}
