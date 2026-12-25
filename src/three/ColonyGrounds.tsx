import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CORNER_RADIUS, CORNERS, GROUNDS } from '../data/colony';
import { useSolarStore } from '../store/useSolarStore';
import type { Rect } from './streetLayout';

const HEDGE_HEIGHT = 0.8;
const WALL_HEIGHT = 1.5;
const PIER = { size: 0.9, height: 4.2 };
const SIGN = { width: GROUNDS.gate.width + 2.6, height: 1.15 };
const LAMP_HEIGHT = 5.2;
const LAMP_REACH = 1.4;
const NIGHT_BELOW_DEG = -2;

interface Block { x: number; y: number; z: number; w: number; h: number; d: number }
const onGround = (r: Rect, h: number, y = 0): Block => ({ x: (r.minX + r.maxX) / 2, y: y + h / 2, z: (r.minZ + r.maxZ) / 2, w: r.maxX - r.minX, h, d: r.maxZ - r.minZ });

/** Many boxes of one material in one draw call. The pointer passes through. */
function Blocks({ blocks, colour, shadow = true, children }: { blocks: Block[]; colour?: string; shadow?: boolean; children?: React.ReactNode }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const place = new THREE.Matrix4();
    blocks.forEach((b, i) => mesh.current!.setMatrixAt(i, place.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y, b.z)));
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [blocks]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, blocks.length]} castShadow={shadow} receiveShadow raycast={() => null}>
      <boxGeometry />
      {children ?? <meshStandardMaterial color={colour} roughness={0.9} />}
    </instancedMesh>
  );
}

/** The name over the gate, in both of the app's languages. */
function signTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [1024, 160];
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#23483a';
  g.fillRect(0, 0, 1024, 160);
  g.fillStyle = '#f6f1e2';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = "600 66px 'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
  g.fillText('মডেল কলোনি', 270, 86);
  g.font = '600 60px system-ui, sans-serif';
  g.fillText('Model Colony', 740, 86);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Everything between the houses: boundary wall and gate, way in, hedges, corner greens and street lamps. */
export function ColonyGrounds() {
  const night = useSolarStore((s) => s.sunState.elevationDeg < NIGHT_BELOW_DEG);
  const sign = useMemo(signTexture, []);
  const { gate, entry, walls, hedges, lamps } = GROUNDS;

  const wallBlocks = useMemo(() => walls.map((r) => onGround(r, WALL_HEIGHT)), [walls]);
  const copings = useMemo(() => walls.map((r) => onGround({ minX: r.minX - 0.08, maxX: r.maxX + 0.08, minZ: r.minZ - 0.08, maxZ: r.maxZ + 0.08 }, 0.12, WALL_HEIGHT)), [walls]);
  const hedgeBlocks = useMemo(() => hedges.map((r) => onGround(r, HEDGE_HEIGHT)), [hedges]);
  const piers = useMemo(() => [-1, 1].map((s): Block => ({ x: gate.x + s * (gate.width / 2 + PIER.size / 2), y: PIER.height / 2, z: gate.z - 0.15, w: PIER.size, h: PIER.height, d: PIER.size })), [gate]);
  const posts = useMemo(
    () => lamps.flatMap((l): Block[] => [
      { x: l.x, y: LAMP_HEIGHT / 2, z: l.z, w: 0.12, h: LAMP_HEIGHT, d: 0.12 },
      { x: l.x + (l.toX * LAMP_REACH) / 2, y: LAMP_HEIGHT, z: l.z + (l.toZ * LAMP_REACH) / 2, w: 0.08 + Math.abs(l.toX) * LAMP_REACH, h: 0.08, d: 0.08 + Math.abs(l.toZ) * LAMP_REACH },
    ]),
    [lamps],
  );
  const heads = useMemo(() => lamps.map((l): Block => ({ x: l.x + l.toX * LAMP_REACH, y: LAMP_HEIGHT - 0.1, z: l.z + l.toZ * LAMP_REACH, w: 0.5, h: 0.12, d: 0.5 })), [lamps]);
  const benches = useMemo(() => CORNERS.flatMap((c) => [-1, 1].map((s): Block => ({ x: c.x + s * 4.75, y: 0.24, z: c.z, w: 0.5, h: 0.48, d: 1.8 }))), []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(entry.minX + entry.maxX) / 2, 0.01, (entry.minZ + entry.maxZ) / 2]} receiveShadow raycast={() => null}>
        <planeGeometry args={[entry.maxX - entry.minX, entry.maxZ - entry.minZ]} />
        <meshStandardMaterial color="#6d716f" roughness={0.7} />
      </mesh>

      <Blocks blocks={wallBlocks} colour="#d9cfb9" />
      <Blocks blocks={copings} colour="#a5604a" />
      <Blocks blocks={hedgeBlocks} colour="#4f7a45" />
      <Blocks blocks={piers} colour="#a5604a" shadow={false} />
      <Blocks blocks={benches} colour="#7a5a3c" />

      {/* Name board across the gate, readable from both sides */}
      {[0, Math.PI].map((turn) => (
        <mesh key={turn} position={[gate.x, PIER.height - 0.35, gate.z - 0.15 + (turn ? -0.1 : 0.1)]} rotation={[0, turn, 0]} raycast={() => null}>
          <boxGeometry args={[SIGN.width, SIGN.height, 0.18]} />
          <meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={night ? 0.55 : 0} roughness={0.7} />
        </mesh>
      ))}

      {/* Corner greens: a pond or a lawn, with a path around it */}
      {CORNERS.map((c) => (
        <group key={`${c.x},${c.z}`} position={[c.x, 0, c.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh position={[0, 0, 0.005]} receiveShadow raycast={() => null}>
            <circleGeometry args={[CORNER_RADIUS, 48]} />
            <meshStandardMaterial color="#7d9a63" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0, 0.02]} receiveShadow raycast={() => null}>
            <ringGeometry args={[4, 5.3, 48]} />
            <meshStandardMaterial color="#cdc3ab" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.02]} receiveShadow raycast={() => null}>
            <circleGeometry args={[c.pond ? 3.7 : 1.4, 40]} />
            <meshStandardMaterial color={c.pond ? '#4f8592' : '#c98a4b'} roughness={c.pond ? 0.12 : 0.95} metalness={c.pond ? 0.25 : 0} />
          </mesh>
        </group>
      ))}

      {/* Street lamps: lit after sunset, with a warm pool on the road. Too thin to shade a panel. */}
      <Blocks blocks={posts} colour="#3c4347" shadow={false} />
      <Blocks blocks={heads} shadow={false}>
        <meshStandardMaterial color="#e9e4d4" emissive="#ffc978" emissiveIntensity={night ? 2.2 : 0} toneMapped={!night} />
      </Blocks>
      {night &&
        lamps.map((l) => (
          <mesh key={`${l.x},${l.z}`} position={[l.x + l.toX * LAMP_REACH, 0.06, l.z + l.toZ * LAMP_REACH]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
            <circleGeometry args={[4.6, 32]} />
            <meshBasicMaterial map={lampPool()} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
    </group>
  );
}

let pool: THREE.CanvasTexture | null = null;
/** Soft warm circle, brightest under the lamp. */
function lampPool(): THREE.CanvasTexture {
  if (pool) return pool;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d')!;
  const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(255,190,110,0.5)');
  fade.addColorStop(0.5, 'rgba(255,180,95,0.18)');
  fade.addColorStop(1, 'rgba(255,170,80,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  pool = new THREE.CanvasTexture(canvas);
  pool.colorSpace = THREE.SRGBColorSpace;
  return pool;
}
