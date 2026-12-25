import type { ReactNode } from 'react';
import type { Rect } from './streetLayout';

/** A flat rectangle of ground at height y. The pointer passes through. */
export function GroundRect({ rect, y, children }: { rect: Rect; y: number; children: ReactNode }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(rect.minX + rect.maxX) / 2, y, (rect.minZ + rect.maxZ) / 2]} receiveShadow raycast={() => null}>
      <planeGeometry args={[rect.maxX - rect.minX, rect.maxZ - rect.minZ]} />
      {children}
    </mesh>
  );
}
