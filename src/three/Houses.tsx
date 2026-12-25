import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { buildHouseGeometry } from './houseGeometry';
import type { House } from '../data/colony';
import { getRoofTileTexture, getTinTexture } from './visualAssets';

/** The colony's houses, drawn together. BuildingMesh adds what makes each one answer the pointer. */
export function Houses({ houses }: { houses: House[] }) {
  const parts = useMemo(() => buildHouseGeometry(houses), [houses]);
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts]);

  // Both sides cast: the shapes have no floors, and back faces alone would leave hollow shadows
  return (
    <group>
      <mesh geometry={parts.plain} castShadow receiveShadow>
        <meshStandardMaterial vertexColors shadowSide={THREE.DoubleSide} roughness={0.85} />
      </mesh>
      <mesh geometry={parts.tile} castShadow receiveShadow>
        <meshStandardMaterial vertexColors shadowSide={THREE.DoubleSide} map={getRoofTileTexture()} roughness={0.85} />
      </mesh>
      <mesh geometry={parts.tin} castShadow receiveShadow>
        <meshStandardMaterial vertexColors shadowSide={THREE.DoubleSide} map={getTinTexture()} roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh geometry={parts.glass} receiveShadow>
        <meshStandardMaterial color="#7f9ca6" roughness={0.15} metalness={0.3} />
      </mesh>
    </group>
  );
}
