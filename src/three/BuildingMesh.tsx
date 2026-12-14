import { useThree } from '@react-three/fiber';
import { useState, useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { Building, RoofObstacle, PlacedPanel } from '../types';
import { useSolarStore } from '../store/useSolarStore';
import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import { SolarPanelMemo } from './SolarPanelMesh';
import { RoofHeatmap } from './RoofHeatmap';
import { PanelGhost } from './PanelGhost';
import { isDragRelease, viewGesture } from './touchGesture';
import { clearPanelSelection, dismissInspectedFirst } from './panelInspect';
import { useGuidanceStore } from '../store/useGuidanceStore';
import { BestSpotsOverlay } from './BestSpotsOverlay';
import { AssetModel } from './assets/AssetModel';
import { OBSTACLE_ASSETS, placeOnRoof } from './assets/manifest';
import { getParapetWalls } from '../simulation/parapets';
import {
  getFacadeBayTexture,
  getRoofMembraneTexture,
  PARAPET_BODY_MATERIAL_PROPS,
  PARAPET_COPING_MATERIAL_PROPS,
} from './visualAssets';

/** Facade bay size used to tile the procedural facade texture (visual only). */
const FACADE_BAY_WIDTH_M = 3.0;
const FACADE_STOREY_HEIGHT_M = 3.2;
/** Height of the light coping cap drawn inside the top of the physical parapet wall. */
const PARAPET_COPING_M = 0.06;

/** Clones a shared texture (same image, own repeat) so each face tiles to its real size. */
function useTiledTexture(base: THREE.Texture | null, repeatU: number, repeatV: number): THREE.Texture | null {
  const tex = useMemo(() => {
    if (!base) return null;
    const t = base.clone();
    t.repeat.set(repeatU, repeatV);
    t.needsUpdate = true;
    return t;
  }, [base, repeatU, repeatV]);
  useEffect(() => () => tex?.dispose(), [tex]);
  return tex;
}

interface BuildingMeshProps {
  building: Building;
}

/** Pointer travel above this is a camera drag, not a click. */
const CLICK_SLOP_PX = 4;

/** On touch, panels are placed only while Manual Studio is the open tab. */
const canPlaceHere = () => !viewGesture.isTouch() || useGuidanceStore.getState().activeSectionTab === 'manual';

export function BuildingMesh({ building }: BuildingMeshProps) {
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const selectBuilding = useSolarStore((s) => s.selectBuilding);
  const setHoveredBuilding = useSolarStore((s) => s.setHoveredBuilding);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const analysisResults = useSolarStore((s) => s.analysisResults);
  const showObstacles = useSolarStore((s) => s.showObstacles);

  // Manual placement state & actions
  const placementMode = useSolarStore((s) => s.placementMode);
  const updateGhostPosition = useSolarStore((s) => s.updateGhostPosition);
  const clearGhostPanel = useSolarStore((s) => s.clearGhostPanel);
  const addPlacedPanel = useSolarStore((s) => s.addPlacedPanel);
  const fillAreaManual = useSolarStore((s) => s.fillAreaManual);
  const getCurrentPanelType = useSolarStore((s) => s.getCurrentPanelType);

  const controls = useThree((s) => s.controls) as { enableRotate: boolean } | null;
  const [hovered, setHovered] = useState(false);
  const [fillDrag, setFillDrag] = useState<{ start: [number, number]; current: [number, number] } | null>(null);
  const isDraggingFill = useRef(false);

  const isSelected = selectedBuildingId === building.id;
  const analysis = analysisResults[building.id];
  const currentPanelType = getCurrentPanelType();

  const { width, length, height, position } = building;
  const [x, y, z] = position;

  // Parapet walls: same geometry the shading raycaster uses (src/simulation/parapets.ts)
  const parapetWalls = getParapetWalls(building);

  // Facade tiles at real bay/storey size on each face (X faces span the building length, Z faces its width)
  const storeys = Math.max(1, Math.round(height / FACADE_STOREY_HEIGHT_M));
  const facadeX = useTiledTexture(getFacadeBayTexture(), Math.max(1, Math.round(length / FACADE_BAY_WIDTH_M)), storeys);
  const facadeZ = useTiledTexture(getFacadeBayTexture(), Math.max(1, Math.round(width / FACADE_BAY_WIDTH_M)), storeys);
  const roofMembrane = useTiledTexture(getRoofMembraneTexture(), Math.max(1, Math.round(width)), Math.max(1, Math.round(length)));
  const facadeColor = building.color || '#55667b';
  const facadeEmissive = isSelected ? '#38bdf8' : hovered ? '#f59e0b' : '#000000';
  const facadeEmissiveIntensity = isSelected ? 0.06 : hovered ? 0.05 : 0;

  const handleRoofPointerMove = (e: any) => {
    if (!isSelected) return;
    const localX = e.point.x - x;
    const localZ = e.point.z - z;

    if (placementMode === 'place') {
      if (viewGesture.isTouch()) return; // a moving finger is orbiting, not aiming
      e.stopPropagation();
      updateGhostPosition(localX, localZ);
    } else if (placementMode === 'fill' && isDraggingFill.current && fillDrag) {
      e.stopPropagation();
      setFillDrag({ start: fillDrag.start, current: [localX, localZ] });
    }
  };

  const handleRoofPointerDown = (e: any) => {
    if (!isSelected) return;
    if (placementMode === 'fill' && canPlaceHere()) {
      e.stopPropagation();
      if (viewGesture.isTouch()) holdCameraForFill();
      const localX = e.point.x - x;
      const localZ = e.point.z - z;
      isDraggingFill.current = true;
      setFillDrag({ start: [localX, localZ], current: [localX, localZ] });
    }
  };

  // One finger draws the fill zone, so it must not orbit too. A second finger abandons the zone.
  const holdCameraForFill = () => {
    if (controls) controls.enableRotate = false;
    const end = () => {
      if (controls) controls.enableRotate = true;
      isDraggingFill.current = false;
      setFillDrag(null);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      window.removeEventListener('pointerdown', end);
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    // Added after this pointerdown has finished bubbling, so only a further finger triggers it
    setTimeout(() => isDraggingFill.current && window.addEventListener('pointerdown', end), 0);
  };

  const handleRoofPointerUp = (e: any) => {
    if (!isSelected) return;
    if (placementMode === 'fill' && isDraggingFill.current && fillDrag) {
      e.stopPropagation();
      isDraggingFill.current = false;
      const minX = Math.min(fillDrag.start[0], fillDrag.current[0]);
      const maxX = Math.max(fillDrag.start[0], fillDrag.current[0]);
      const minZ = Math.min(fillDrag.start[1], fillDrag.current[1]);
      const maxZ = Math.max(fillDrag.start[1], fillDrag.current[1]);

      setFillDrag(null);

      // Only fill if rectangle has sufficient dimension (at least 1m x 1m)
      if (maxX - minX >= 1.0 && maxZ - minZ >= 1.0) {
        fillAreaManual({ minX, maxX, minZ, maxZ });
      }
    }
  };

  const handleRoofClick = (e: any) => {
    e.stopPropagation();
    if (isDragRelease(e.delta, CLICK_SLOP_PX)) return; // an orbit drag that ended here is not a click
    if (!isSelected) {
      if (viewGesture.isTouch() && dismissInspectedFirst()) return;
      selectBuilding(building.id);
      return;
    }

    // Tapping bare roof puts away the inspected panel
    if (placementMode === 'select' && viewGesture.isTouch()) clearPanelSelection();

    if (placementMode === 'place' && canPlaceHere()) {
      const localX = e.point.x - x;
      const localZ = e.point.z - z;
      updateGhostPosition(localX, localZ);
      const activeGhost = useSolarStore.getState().ghostPanel;

      if (activeGhost?.isValid) {
        const panelType = currentPanelType;
        const newPanel: PlacedPanel = {
          id: `manual-panel-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          gridCol: 0,
          gridRow: 0,
          localX: activeGhost.localX,
          localZ: activeGhost.localZ,
          width: activeGhost.orientation === 'portrait' ? panelType.width : panelType.length,
          length: activeGhost.orientation === 'portrait' ? panelType.length : panelType.width,
          orientation: activeGhost.orientation,
          tiltDegrees: SIMULATION_ASSUMPTIONS.installedPanelTiltDeg,
          wattage: panelType.wattage,
          exposureScore: activeGhost.exposureScore,
          annualKWh: activeGhost.annualKWh,
        };
        addPlacedPanel(newPanel);
        // Refresh ghost preview against newly placed panel. A finger has left the spot, where the
        // preview would now read as an overlap error, so touch just shows the new panel.
        if (viewGesture.isTouch()) clearGhostPanel();
        else updateGhostPosition(localX, localZ);
      }
    }
  };

  return (
    <group position={[x, y, z]}>
      {/* Main Building Structure */}
      <mesh
        position={[0, height / 2, 0]}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          // Re-selecting clears the layout, so ignore orbit drags and clicks on the current building.
          if (isDragRelease(e.delta, CLICK_SLOP_PX)) return;
          if (isSelected) {
            // Its own wall is empty space as far as an inspected panel is concerned
            if (viewGesture.isTouch()) clearPanelSelection();
            return;
          }
          if (viewGesture.isTouch() && dismissInspectedFirst()) return;
          selectBuilding(building.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          setHoveredBuilding(building.id);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          setHoveredBuilding(null);
          document.body.style.cursor = 'default';
        }}
      >
        <boxGeometry args={[width, height, length]} />
        {/* Box faces: 0 +X, 1 -X, 2 top, 3 bottom, 4 +Z, 5 -Z */}
        {[0, 1, 4, 5].map((i) => (
          <meshStandardMaterial
            key={i}
            attach={`material-${i}`}
            map={i < 2 ? facadeX : facadeZ}
            color={facadeColor}
            roughness={0.7}
            metalness={0.08}
            emissive={facadeEmissive}
            emissiveIntensity={facadeEmissiveIntensity}
          />
        ))}
        <meshStandardMaterial attach="material-2" color="#3f5066" roughness={0.85} />
        <meshStandardMaterial attach="material-3" color="#1e293b" roughness={0.9} />
      </mesh>

      {/* Ground-floor plinth band (decorative, not a shading occluder) */}
      <mesh position={[0, 0.45, 0]} receiveShadow>
        <boxGeometry args={[width + 0.08, 0.9, length + 0.08]} />
        <meshStandardMaterial color="#3a4352" roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Rooftop Base Surface (Flat roof) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, height + 0.01, 0]}
        receiveShadow
        onClick={handleRoofClick}
        onPointerMove={handleRoofPointerMove}
        onPointerDown={handleRoofPointerDown}
        onPointerUp={handleRoofPointerUp}
        onPointerLeave={() => {
          // A lifted finger also "leaves": keep its preview so a rejected spot stays explained
          if (placementMode === 'place' && !viewGesture.isTouch()) {
            clearGhostPanel();
          }
        }}
      >
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial
          map={roofMembrane}
          color="#8d99a8"
          roughness={0.9}
          metalness={0.02}
        />
      </mesh>

      {/* Invisible Interactive Top Hit Plane (Ensures continuous raycasting over obstacles and heatmaps) */}
      {isSelected && (placementMode === 'place' || placementMode === 'fill') && (
        <mesh
          position={[0, height + 0.08, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={handleRoofClick}
          onPointerMove={handleRoofPointerMove}
          onPointerDown={handleRoofPointerDown}
          onPointerUp={handleRoofPointerUp}
          onPointerOver={() => {
            if (placementMode === 'place') {
              document.body.style.cursor = 'crosshair';
            }
          }}
          onPointerLeave={() => {
            document.body.style.cursor = 'default';
            if (placementMode === 'place' && !viewGesture.isTouch()) {
              clearGhostPanel();
            }
          }}
        >
          <planeGeometry args={[width, length]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* Fill Area Drag Preview Box */}
      {fillDrag && (
        (() => {
          const minX = Math.min(fillDrag.start[0], fillDrag.current[0]);
          const maxX = Math.max(fillDrag.start[0], fillDrag.current[0]);
          const minZ = Math.min(fillDrag.start[1], fillDrag.current[1]);
          const maxZ = Math.max(fillDrag.start[1], fillDrag.current[1]);
          const boxW = Math.max(0.1, maxX - minX);
          const boxL = Math.max(0.1, maxZ - minZ);
          const centerX = (minX + maxX) / 2;
          const centerZ = (minZ + maxZ) / 2;

          return (
            <group position={[centerX, height + 0.12, centerZ]}>
              <mesh>
                <boxGeometry args={[boxW, 0.05, boxL]} />
                <meshStandardMaterial color="#0284c7" transparent opacity={0.35} depthWrite={false} />
              </mesh>
              <lineSegments>
                <edgesGeometry args={[new THREE.BoxGeometry(boxW, 0.06, boxL)]} />
                <lineBasicMaterial color="#38bdf8" linewidth={2} />
              </lineSegments>
            </group>
          );
        })()
      )}

      {/* Roof Parapet Rim (Edge perimeter) */}
      <group position={[0, height, 0]}>
        {/* Each wall = masonry body + light coping cap. Together they fill exactly the physical
            wall box the raycaster uses (same footprint, same total height). */}
        {parapetWalls.map((wall) => {
          const coping = Math.min(PARAPET_COPING_M, wall.sizeY / 2);
          const bodyH = wall.sizeY - coping;
          return (
            <group key={wall.side} position={[wall.centerX, 0, wall.centerZ]}>
              <mesh position={[0, bodyH / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[wall.sizeX, bodyH, wall.sizeZ]} />
                <meshStandardMaterial {...PARAPET_BODY_MATERIAL_PROPS} />
              </mesh>
              <mesh position={[0, bodyH + coping / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[wall.sizeX, coping, wall.sizeZ]} />
                <meshStandardMaterial {...PARAPET_COPING_MATERIAL_PROPS} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Selected Indicator Outline Ring / Ground Marker */}
      {isSelected && (
        <group position={[0, 0.08, 0]}>
          <lineSegments>
            <edgesGeometry
              args={[new THREE.BoxGeometry(width + 0.8, 0.1, length + 0.8)]}
            />
            <lineBasicMaterial color="#38bdf8" linewidth={2} />
          </lineSegments>
          {/* Subtle ground glow plane */}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[width + 2, length + 2]} />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={0.08}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Rooftop Obstacles */}
      {showObstacles &&
        building.roofObstacles.map((obs) => (
          <ObstacleMesh
            key={obs.id}
            obstacle={obs}
            roofHeight={height}
          />
        ))}

      {/* Heatmap (rendered whenever building is selected, displaying live shading or annual exposure) */}
      {isSelected && (
        <RoofHeatmap building={building} analysis={analysis} />
      )}

      {/* Placed Solar Panels (only on selected building) */}
      {isSelected &&
        placedPanels.map((panel) => (
          <SolarPanelMemo
            key={panel.id}
            panel={panel}
            roofHeight={height}
            buildingPosition={position}
          />
        ))}

      {/* Ghost Panel Preview (FR-7.2 & FR-7.3) */}
      {isSelected && (
        <PanelGhost building={building} panelType={currentPanelType} />
      )}

      {/* Best Spots Ranking Overlay (FR-7.6) */}
      {isSelected && (
        <BestSpotsOverlay building={building} />
      )}
    </group>
  );
}

/**
 * A building that is only scenery: the same facade, roof, parapet and equipment as the others, with
 * nothing to select. The building itself casts no shadow, because the solar model leaves it out
 * (its equipment shades only its own roof). It stops the pointer, so a click cannot reach a building
 * hidden behind it.
 */
export function SceneryMesh({ building }: { building: Building }) {
  const { width, length, height, position, color, roofObstacles } = building;
  const storeys = Math.max(1, Math.round(height / FACADE_STOREY_HEIGHT_M));
  const facadeX = useTiledTexture(getFacadeBayTexture(), Math.max(1, Math.round(length / FACADE_BAY_WIDTH_M)), storeys);
  const facadeZ = useTiledTexture(getFacadeBayTexture(), Math.max(1, Math.round(width / FACADE_BAY_WIDTH_M)), storeys);
  const roofMembrane = useTiledTexture(getRoofMembraneTexture(), Math.round(width), Math.round(length));

  return (
    <group position={[position[0], position[1], position[2]]}>
      <mesh
        position={[0, height / 2, 0]}
        receiveShadow
        onClick={(e) => e.stopPropagation()}
        onPointerOver={(e) => e.stopPropagation()}
      >
        <boxGeometry args={[width, height, length]} />
        {[0, 1, 4, 5].map((i) => (
          <meshStandardMaterial key={i} attach={`material-${i}`} map={i < 2 ? facadeX : facadeZ} color={color} roughness={0.7} metalness={0.08} />
        ))}
        <meshStandardMaterial attach="material-2" color="#3f5066" roughness={0.85} />
        <meshStandardMaterial attach="material-3" color="#1e293b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.45, 0]} receiveShadow>
        <boxGeometry args={[width + 0.08, 0.9, length + 0.08]} />
        <meshStandardMaterial color="#3a4352" roughness={0.9} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, height + 0.01, 0]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial map={roofMembrane} color="#8d99a8" roughness={0.9} metalness={0.02} />
      </mesh>
      {getParapetWalls(building).map((wall) => (
        <mesh key={wall.side} position={[wall.centerX, height + wall.sizeY / 2, wall.centerZ]} receiveShadow>
          <boxGeometry args={[wall.sizeX, wall.sizeY, wall.sizeZ]} />
          <meshStandardMaterial {...PARAPET_COPING_MATERIAL_PROPS} />
        </mesh>
      ))}
      {roofObstacles.map((obs) => (
        <ObstacleMesh key={obs.id} obstacle={obs} roofHeight={height} />
      ))}
    </group>
  );
}

/**
 * Rooftop equipment: the Blender model, fitted to the obstacle's shading box. The simple shape
 * below is drawn while it loads or if it cannot be loaded.
 */
function ObstacleMesh({ obstacle, roofHeight }: { obstacle: RoofObstacle; roofHeight: number }) {
  const { type } = obstacle;
  const shape = <ObstacleShape obstacle={obstacle} roofHeight={roofHeight} />;
  const assetId = OBSTACLE_ASSETS[type];
  if (!assetId) return shape;
  // Already inside the building's group, so only the roof height is added.
  const { position, scale } = placeOnRoof({ position: [0, 0, 0], height: roofHeight }, obstacle, assetId);
  // The fallback is in building coordinates, so it must not inherit the model's placement.
  return <AssetModel id={assetId} fallback={shape} position={position} scale={scale} />;
}

function ObstacleShape({
  obstacle,
  roofHeight,
}: {
  obstacle: RoofObstacle;
  roofHeight: number;
}) {
  const { relX, relZ, width, length, height, type } = obstacle;
  const posY = roofHeight + height / 2;

  switch (type) {
    case 'hvac':
      return (
        <group position={[relX, posY, relZ]}>
          {/* Main chiller housing (Galvanized sheet metal) */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[width, height, length]} />
            <meshStandardMaterial color="#78889b" roughness={0.4} metalness={0.65} />
          </mesh>
          {/* Top exhaust fan grill */}
          <mesh position={[0, height / 2 + 0.05, 0]}>
            <cylinderGeometry args={[Math.min(width, length) * 0.35, Math.min(width, length) * 0.35, 0.1, 16]} />
            <meshStandardMaterial color="#2d3748" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      );

    case 'water_tank':
      return (
        <group position={[relX, posY, relZ]}>
          {/* Elevated Tank Support Frame (Structural dark steel) */}
          <mesh position={[0, -height * 0.35, 0]} castShadow>
            <boxGeometry args={[width * 0.9, height * 0.3, length * 0.9]} />
            <meshStandardMaterial color="#47586e" metalness={0.75} roughness={0.45} />
          </mesh>
          {/* Cylindrical Storage Tank (Reflective stainless steel) */}
          <mesh position={[0, height * 0.15, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[width * 0.45, width * 0.45, height * 0.7, 16]} />
            <meshStandardMaterial color="#dbeafe" metalness={0.65} roughness={0.25} />
          </mesh>
        </group>
      );

    case 'utility_room':
    default:
      return (
        <group position={[relX, posY, relZ]}>
          {/* Concrete Penthouse Room (Architectural concrete masonry) */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[width, height, length]} />
            <meshStandardMaterial color="#54657a" roughness={0.75} metalness={0.1} />
          </mesh>
          {/* Rooftop access door */}
          <mesh position={[0, -height * 0.15, length / 2 + 0.02]}>
            <planeGeometry args={[1.0, 1.9]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.35} />
          </mesh>
          {/* Roof coping slab */}
          <mesh position={[0, height / 2 + 0.05, 0]} castShadow>
            <boxGeometry args={[width + 0.2, 0.1, length + 0.2]} />
            <meshStandardMaterial color="#3b4b5f" roughness={0.65} />
          </mesh>
        </group>
      );
  }
}
