/**
 * Test scene for the Blender models, at /asset-lab.html on the dev server. Not part of the build.
 * Green wireframes are the shading boxes. Add ?broken to see the fallbacks, ?proxies=0 to hide boxes.
 */
import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { INITIAL_BUILDINGS } from '../data/buildings';
import { buildNeighborhoodOccluders } from '../simulation/shadowRaycaster';
import { AssetModel } from '../three/assets/AssetModel';
import { ASSETS, placeOnRoof, type AssetId } from '../three/assets/manifest';

const query = new URLSearchParams(location.search);
const apex = INITIAL_BUILDINGS.find((b) => b.id === 'bldg-3')!;
const boxes = buildNeighborhoodOccluders(INITIAL_BUILDINGS, apex.id).filter((o) => o.id.startsWith('target-obs'));
const equipment: Partial<Record<string, AssetId>> = { hvac: 'roof_hvac', water_tank: 'roof_water_tank' };

type Vec3 = [number, number, number];

function Block({ size, color, wire }: { size: Vec3; color: string; wire?: boolean }) {
  return (
    <mesh position={[0, size[1] / 2, 0]} castShadow={!wire}>
      <boxGeometry args={size} />
      {wire ? <meshBasicMaterial color={color} wireframe /> : <meshStandardMaterial color={color} />}
    </mesh>
  );
}

function Placed({ id, position, scale }: { id: AssetId; position: Vec3; scale?: Vec3 }) {
  return (
    <group position={position} scale={scale}>
      <AssetModel id={id} url={query.has('broken') ? '/models/missing.glb' : undefined} fallback={<Block size={[...ASSETS[id].size]} color="#c2410c" />} />
    </group>
  );
}

function Lab() {
  return (
    <Canvas shadows camera={{ position: window.innerWidth < 600 ? [28, 48, 64] : [14, 24, 32], fov: 42 }} onCreated={(s) => Object.assign(window, { __lab: s })}>
      <color attach="background" args={['#0f172a']} />
      <hemisphereLight args={['#bfd4ff', '#1e293b', 1.1]} />
      <directionalLight position={[20, 40, 25]} intensity={2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>

      {/* Apex Lofts as a plain block, moved to the origin, with its real rooftop obstacles. */}
      <group position={[-7, 0, 0]}>
        <mesh position={[0, apex.height / 2, 0]} receiveShadow castShadow>
          <boxGeometry args={[apex.width, apex.height, apex.length]} />
          <meshStandardMaterial color={apex.color} />
        </mesh>
        {apex.roofObstacles.map((o) => {
          const id = equipment[o.type];
          if (!id) return null;
          const { position, scale } = placeOnRoof(apex, o, id);
          // The block sits at the origin, so take Apex's own offset back out.
          return <Placed key={o.id} id={id} position={[position[0] - apex.position[0], position[1], position[2] - apex.position[2]]} scale={scale} />;
        })}
        {query.get('proxies') !== '0' &&
          boxes.map((b) => (
            <group key={b.id} position={[(b.minX + b.maxX) / 2 - apex.position[0], b.minY, (b.minZ + b.maxZ) / 2 - apex.position[2]]}>
              <Block size={[b.maxX - b.minX, b.maxY - b.minY, b.maxZ - b.minZ]} color="#4ade80" wire />
            </group>
          ))}
      </group>

      <Placed id="bldg_context_midrise" position={[11, 0, -3]} />
      <Placed id="tree_street" position={[7, 0, 9]} />
      <Placed id="tree_street" position={[13, 0, 9]} />
      <OrbitControls target={[0, 6, 0]} />
    </Canvas>
  );
}

createRoot(document.getElementById('root')!).render(<Lab />);
