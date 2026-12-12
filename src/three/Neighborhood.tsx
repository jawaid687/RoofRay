import { useMemo } from 'react';
import { useSolarStore } from '../store/useSolarStore';
import * as THREE from 'three';
import { BuildingMesh } from './BuildingMesh';

// Decorative trees share one geometry/material set (no per-tree GPU resources)
const TREE_TRUNK_GEOMETRY = new THREE.CylinderGeometry(0.16, 0.26, 2.4, 6);
const TREE_CANOPY_GEOMETRY = new THREE.IcosahedronGeometry(1.5, 0);
const TREE_TRUNK_MATERIAL = new THREE.MeshStandardMaterial({ color: '#5b3a22', roughness: 0.95 });
const TREE_CANOPY_MATERIAL = new THREE.MeshStandardMaterial({ color: '#2f6b3a', roughness: 0.85, flatShading: true });
const TREE_CANOPY_LIGHT_MATERIAL = new THREE.MeshStandardMaterial({ color: '#3f8a4a', roughness: 0.85, flatShading: true });

export function Neighborhood() {
  const buildings = useSolarStore((s) => s.buildings);

  // Decorative trees placed along sidewalks
  const treePositions = useMemo(() => [
    [-30, 0, -20],
    [-24, 0, -20],
    [-8, 0, -10],
    [-6, 0, 10],
    [6, 0, -10],
    [8, 0, 10],
    [26, 0, -18],
    [30, 0, -22],
    [-2, 0, 18],
    [4, 0, 18],
    [-24, 0, 24],
    [28, 0, 26],
  ], []);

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

      {/* Main East-West Asphalt Roadway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 5]} receiveShadow>
        <planeGeometry args={[140, 12]} />
        <meshStandardMaterial color="#212c40" roughness={0.7} />
      </mesh>

      {/* Main North-South Asphalt Roadway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
        <planeGeometry args={[12, 140]} />
        <meshStandardMaterial color="#212c40" roughness={0.7} />
      </mesh>

      {/* East-West Yellow Centerline Road Markings */}
      <group position={[0, 0.03, 5]}>
        {Array.from({ length: 14 }).map((_, i) => (
          <mesh
            key={`ew-line-${i}`}
            position={[-60 + i * 9.5, 0, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[4.5, 0.3]} />
            <meshBasicMaterial color="#fbbf24" />
          </mesh>
        ))}
      </group>

      {/* North-South Yellow Centerline Road Markings */}
      <group position={[0, 0.035, 0]}>
        {Array.from({ length: 14 }).map((_, i) => (
          <mesh
            key={`ns-line-${i}`}
            position={[0, 0, -60 + i * 9.5]}
            rotation={[-Math.PI / 2, 0, Math.PI / 2]}
          >
            <planeGeometry args={[4.5, 0.3]} />
            <meshBasicMaterial color="#fbbf24" />
          </mesh>
        ))}
      </group>

      {/* Concrete Sidewalk Curbs / Pedestrian Walkways */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-25, 0.04, -14]} receiveShadow>
        <planeGeometry args={[36, 18]} />
        <meshStandardMaterial color="#475569" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[24, 0.04, -14]} receiveShadow>
        <planeGeometry args={[34, 18]} />
        <meshStandardMaterial color="#475569" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-24, 0.04, 24]} receiveShadow>
        <planeGeometry args={[34, 22]} />
        <meshStandardMaterial color="#475569" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[24, 0.04, 24]} receiveShadow>
        <planeGeometry args={[34, 22]} />
        <meshStandardMaterial color="#475569" roughness={0.8} />
      </mesh>

      {/* Decorative Urban Trees */}
      {treePositions.map(([tx, ty, tz], i) => (
        <group key={`tree-${i}`} position={[tx, ty, tz]}>
          {/* Tree Trunk */}
          <mesh position={[0, 1.2, 0]} castShadow geometry={TREE_TRUNK_GEOMETRY} material={TREE_TRUNK_MATERIAL} />
          {/* Layered low-poly canopy (shared geometry and materials) */}
          <mesh position={[0, 3.0, 0]} scale={1 + (i % 3) * 0.08} castShadow receiveShadow geometry={TREE_CANOPY_GEOMETRY} material={TREE_CANOPY_MATERIAL} />
          <mesh position={[0.35, 3.9, -0.2]} scale={0.7} castShadow geometry={TREE_CANOPY_GEOMETRY} material={TREE_CANOPY_LIGHT_MATERIAL} />
        </group>
      ))}

      {/* Render All Neighborhood Buildings */}
      {buildings.map((bldg) => (
        <BuildingMesh key={bldg.id} building={bldg} />
      ))}
    </group>
  );
}
