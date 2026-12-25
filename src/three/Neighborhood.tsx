import { useMemo, type ReactNode } from 'react';
import { useSolarStore } from '../store/useSolarStore';
import * as THREE from 'three';
import { GROUND_RADIUS } from './SkyDome';
import { Houses } from './Houses';
import { ColonyGrounds } from './ColonyGrounds';
import { INITIAL_BUILDINGS } from '../data/buildings';
import { COLONY_HOUSES, COLONY_TREES } from '../data/colony';
import { BuildingMesh } from './BuildingMesh';
import { buildStreetLayout, TREE_TRUNK_RADIUS, type Rect, type Tree } from './streetLayout';
import { TreeModels } from './assets/AssetModel';
import { TREE_VARIANTS } from './assets/manifest';

// Decorative trees share one geometry/material set (no per-tree GPU resources)
const TREE_TRUNK_GEOMETRY = new THREE.CylinderGeometry(0.16, TREE_TRUNK_RADIUS, 2.4, 6);
const TREE_CANOPY_GEOMETRY = new THREE.IcosahedronGeometry(1.2, 0);
const TREE_TRUNK_MATERIAL = new THREE.MeshStandardMaterial({ color: '#5b3a22', roughness: 0.95 });
const TREE_CANOPY_MATERIAL = new THREE.MeshStandardMaterial({ color: '#2f6b3a', roughness: 0.85, flatShading: true });

/** Round lawn: solid under the site, transparent at the rim. */
const GROUND_GEOMETRY = (() => {
  const geometry = new THREE.RingGeometry(0, GROUND_RADIUS, 96, 24);
  const position = geometry.getAttribute('position');
  const colours: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const r = Math.hypot(position.getX(i), position.getY(i)) / GROUND_RADIUS;
    colours.push(1, 1, 1, 1 - THREE.MathUtils.smoothstep(r, 0.66, 0.98));
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 4));
  return geometry;
})();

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

  // The ring road goes round the eight buildings in the middle; the houses stand outside it
  const streets = useMemo(() => buildStreetLayout(INITIAL_BUILDINGS), []);

  return (
    <group>
      {/* Grass, fading into the haze at its edge so the ground meets the sky without a border */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} geometry={GROUND_GEOMETRY} renderOrder={-1} receiveShadow>
        <meshStandardMaterial color="#8c9f78" roughness={0.95} vertexColors transparent />
      </mesh>

      {/* Ring road, with its lane marks and the sidewalk on the buildings' side */}
      {Object.entries(streets.roads).map(([side, r]) => (
        <GroundRect key={`road-${side}`} rect={r} y={0.01}>
          <meshStandardMaterial color="#6d716f" roughness={0.7} />
        </GroundRect>
      ))}
      {streets.dashes.map((r, i) => (
        <GroundRect key={`lane-${i}`} rect={r} y={0.03}>
          <meshStandardMaterial color="#e8b93a" roughness={0.7} />
        </GroundRect>
      ))}
      {Object.entries(streets.sidewalks).map(([side, r]) => (
        <GroundRect key={`walk-${side}`} rect={r} y={0.04}>
          <meshStandardMaterial color="#cfcdc6" roughness={0.8} />
        </GroundRect>
      ))}

      {/* Trees: each shape is drawn once for all its copies. Their crowns are counted as shade (data/colony.ts). */}
      {TREE_VARIANTS.map((id, variant) => {
        const trees = COLONY_TREES.filter((t) => t.variant === variant);
        return <TreeModels key={id} id={id} trees={trees} fallback={<SimpleTrees trees={trees} />} />;
      })}

      {/* The colony's plots, gate, greens and houses */}
      <ColonyGrounds />
      <Houses houses={COLONY_HOUSES} />

      {/* Render All Neighborhood Buildings */}
      {buildings.map((bldg) => (
        <BuildingMesh key={bldg.id} building={bldg} />
      ))}
    </group>
  );
}
