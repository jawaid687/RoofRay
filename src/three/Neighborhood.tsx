import { useMemo, type ReactNode } from 'react';
import { useSolarStore } from '../store/useSolarStore';
import * as THREE from 'three';
import { BuildingMesh, SceneryMesh } from './BuildingMesh';
import { buildStreetLayout, TREE_TRUNK_RADIUS, type Rect, type Tree } from './streetLayout';
import { TreeModels } from './assets/AssetModel';
import { BACKGROUND_BUILDINGS } from './backgroundBuildings';
import { TREE_VARIANTS } from './assets/manifest';

// Decorative trees share one geometry/material set (no per-tree GPU resources)
const TREE_TRUNK_GEOMETRY = new THREE.CylinderGeometry(0.16, TREE_TRUNK_RADIUS, 2.4, 6);
const TREE_CANOPY_GEOMETRY = new THREE.IcosahedronGeometry(1.2, 0);
const TREE_TRUNK_MATERIAL = new THREE.MeshStandardMaterial({ color: '#5b3a22', roughness: 0.95 });
const TREE_CANOPY_MATERIAL = new THREE.MeshStandardMaterial({ color: '#2f6b3a', roughness: 0.85, flatShading: true });

/** A flat rectangle of ground at height y. */
function GroundRect({ rect, y, children }: { rect: Rect; y: number; children: ReactNode }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(rect.minX + rect.maxX) / 2, y, (rect.minZ + rect.maxZ) / 2]} receiveShadow>
      <planeGeometry args={[rect.maxX - rect.minX, rect.maxZ - rect.minZ]} />
      {children}
    </mesh>
  );
}

/** Built-in tree shapes, drawn while a model loads or if it cannot be loaded. */
function SimpleTrees({ trees }: { trees: Tree[] }) {
  return (
    <>
      {trees.map((t) => (
        <group key={`${t.x},${t.z}`} position={[t.x, 0, t.z]} rotation={[0, t.turn, 0]} scale={t.scale}>
          <mesh position={[0, 1.2, 0]} castShadow geometry={TREE_TRUNK_GEOMETRY} material={TREE_TRUNK_MATERIAL} />
          <mesh position={[0, 3.0, 0]} castShadow receiveShadow geometry={TREE_CANOPY_GEOMETRY} material={TREE_CANOPY_MATERIAL} />
        </group>
      ))}
    </>
  );
}

export function Neighborhood() {
  const buildings = useSolarStore((s) => s.buildings);

  const streets = useMemo(() => buildStreetLayout(buildings), [buildings]);

  return (
    <group>
      {/* Surrounding Ground Plane (Muted charcoal grass/terrain) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial color="#1a2433" roughness={0.95} />
      </mesh>

      {/* Urban Ground Grid Guide */}
      <gridHelper
        args={[140, 70, '#475569', '#253347']}
        position={[0, -0.02, 0]}
        onUpdate={(g) => {
          // Subtle survey grid: present for scale, not competing with the buildings
          const mats = Array.isArray(g.material) ? g.material : [g.material];
          mats.forEach((m) => { m.transparent = true; m.opacity = 0.35; });
        }}
      />

      {/* Ring road, with its lane marks and the sidewalk on the buildings' side */}
      {Object.entries(streets.roads).map(([side, r]) => (
        <GroundRect key={`road-${side}`} rect={r} y={0.01}>
          <meshStandardMaterial color="#212c40" roughness={0.7} />
        </GroundRect>
      ))}
      {streets.dashes.map((r, i) => (
        <GroundRect key={`lane-${i}`} rect={r} y={0.03}>
          <meshBasicMaterial color="#fbbf24" />
        </GroundRect>
      ))}
      {Object.entries(streets.sidewalks).map(([side, r]) => (
        <GroundRect key={`walk-${side}`} rect={r} y={0.04}>
          <meshStandardMaterial color="#475569" roughness={0.8} />
        </GroundRect>
      ))}

      {/* Trees: each shape is drawn once for all its copies. Visual only; they cast no shade on the numbers. */}
      {TREE_VARIANTS.map((id, variant) => {
        const trees = streets.trees.filter((t) => t.variant === variant);
        return <TreeModels key={id} id={id} trees={trees} fallback={<SimpleTrees trees={trees} />} />;
      })}

      {/* Scenery buildings beyond the ring road. Not selectable and not in the solar model. */}
      {BACKGROUND_BUILDINGS.map((bldg) => (
        <SceneryMesh key={bldg.id} building={bldg} />
      ))}

      {/* Render All Neighborhood Buildings */}
      {buildings.map((bldg) => (
        <BuildingMesh key={bldg.id} building={bldg} />
      ))}
    </group>
  );
}
