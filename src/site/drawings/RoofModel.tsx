import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { INITIAL_BUILDINGS } from '../../data/buildings';
import { getParapetWalls } from '../../simulation/parapets';
import type { Building } from '../../types';
import figures from '../figures.json';
import { MATERIAL } from '../palette';
import { SAMPLE, SAMPLE_GRID, useSunClock } from '../sunClock';

type Size = [number, number, number];
const BRICK = new Set(['bldg-5', 'bldg-7', 'bldg-4', 'bldg-6']);

/** Where to stand and what to look at. The first is the live view; the others are for still pictures. */
export const VIEWS = {
  roof: { eye: [-62, 54, 6], target: [-14, 6, -1.5], fov: 34 },
  tank: { eye: [-41, 19, 8], target: [-15, 10.5, -5], fov: 34 },
  panels: { eye: [-20, 27, 5], target: [-12.5, 10, -8.5], fov: 38 },
  street: { eye: [-40, 21, 62], target: [6, 5, 12], fov: 34 },
  above: { eye: [-74, 66, -4], target: [-6, 0, 3], fov: 36 },
} as const;
export type View = keyof typeof VIEWS;

function Block({ at, size, colour }: { at: Size; size: Size; colour: string }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={colour} roughness={0.95} />
    </mesh>
  );
}

function House({ building: b }: { building: Building }) {
  const brick = BRICK.has(b.id);
  const wall = brick ? MATERIAL.brickLit : b.id === SAMPLE.id ? MATERIAL.marble : '#d5dad7';
  const floors = Math.floor(b.height / 3.2);
  return (
    <group position={b.position}>
      <Block at={[0, b.height / 2, 0]} size={[b.width, b.height, b.length]} colour={wall} />
      {/* Marble bands between the floors, as in the walls of the page */}
      {Array.from({ length: floors }, (_, i) => (
        <mesh key={i} position={[0, (i + 1) * (b.height / (floors + 1)), 0]} receiveShadow>
          <boxGeometry args={[b.width + 0.08, 0.22, b.length + 0.08]} />
          <meshStandardMaterial color={b.id === SAMPLE.id ? '#aab4af' : MATERIAL.marble} roughness={0.8} />
        </mesh>
      ))}
      {getParapetWalls(b).map((w) => (
        <Block key={w.side} at={[w.centerX, b.height + w.sizeY / 2, w.centerZ]} size={[w.sizeX, w.sizeY, w.sizeZ]} colour={wall} />
      ))}
      {b.roofObstacles.map((o) => (
        <Block key={o.id} at={[o.relX, b.height + o.height / 2, o.relZ]} size={[o.width, o.height, o.length]} colour="#dfe4e1" />
      ))}
    </group>
  );
}

/** The sample roof's cells, coloured by the planner's own shade check, with the demo's panels. */
function SampleRoof() {
  const lit = useSunClock((s) => s.moment.lit);
  const invalidate = useThree((s) => s.invalidate);
  const { cols, rows, cells } = SAMPLE_GRID;
  const texture = useMemo(() => {
    const t = new THREE.DataTexture(new Uint8Array(cols * rows * 4), cols, rows);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    return t;
  }, [cols, rows]);
  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => {
    const data = texture.image.data as Uint8Array;
    cells.forEach((cell, i) => {
      const [r, g, b] = cell.classification === 'obstacle' ? [150, 160, 155] : lit[i] ? [255, 205, 60] : [52, 84, 78];
      const line = (cell.gridX + cell.gridZ) % 2 ? 0 : 7; // a faint chequer, so single cells can be seen
      data.set([r - line, g - line, b - line, 255], ((rows - 1 - cell.gridZ) * cols + cell.gridX) * 4);
    });
    texture.needsUpdate = true;
    invalidate();
  }, [lit, texture, cells, cols, rows, invalidate]);
  const [x, , z] = SAMPLE.position;
  return (
    <group position={[x, SAMPLE.height, z]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.04}>
        <planeGeometry args={[SAMPLE.width - 0.4, SAMPLE.length - 0.4]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {figures.layout.map(([px, pz, w, l], i) => (
        <group key={i} position={[px, 0.32, pz]} rotation-x={THREE.MathUtils.degToRad(10)}>
          <mesh>
            <boxGeometry args={[w, 0.08, l]} />
            <meshStandardMaterial color="#e8eeeb" />
          </mesh>
          <mesh position-y={0.03}>
            <boxGeometry args={[w - 0.12, 0.06, l - 0.12]} />
            <meshStandardMaterial color="#12303d" roughness={0.35} metalness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Sunlight() {
  const { sun, height } = useSunClock((s) => s.moment);
  const invalidate = useThree((s) => s.invalidate);
  const light = useRef<THREE.DirectionalLight>(null);
  useEffect(() => invalidate(), [sun, invalidate]);
  const low = Math.max(0, 1 - height / 35);
  const colour = new THREE.Color('#fff6e2').lerp(new THREE.Color('#ff9a4d'), low * 0.8);
  const strength = Math.min(1, Math.max(0, height) / 8);
  return (
    <>
      <hemisphereLight args={['#e4f0ef', '#aab4ae', 1.1 + strength * 0.7]} />
      <directionalLight ref={light} position={[sun[0] * 120, sun[1] * 120, sun[2] * 120]} color={colour} intensity={3.6 * strength} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.06}>
        <orthographicCamera attach="shadow-camera" args={[-62, 62, 62, -62, 1, 260]} />
      </directionalLight>
    </>
  );
}

/** Stands a little to the side of the opening as the pointer moves, so the depth of the model reads. */
function Viewer({ still, view }: { still: boolean; view: View }) {
  const { camera, invalidate, size } = useThree();
  const aim = useRef(new THREE.Vector2());
  const [eye, target] = useMemo(() => [new THREE.Vector3(...VIEWS[view].eye), new THREE.Vector3(...VIEWS[view].target)], [view]);
  useEffect(() => {
    if (still) return;
    const move = (e: PointerEvent) => {
      aim.current.set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
      invalidate();
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [still, invalidate]);
  useEffect(() => invalidate(), [size, invalidate]);
  useFrame(() => {
    const wanted = eye.clone().add(new THREE.Vector3(aim.current.x * 5, -aim.current.y * 6, aim.current.x * 10));
    const far = camera.position.distanceTo(wanted);
    camera.position.lerp(wanted, far > 40 || still ? 1 : 0.08);
    camera.lookAt(target);
    if (far > 0.02 && !still) invalidate();
  });
  return null;
}

export default function RoofModel({ still, label, view = 'roof' }: { still: boolean; label: string; view?: View }) {
  return (
    <Canvas shadows frameloop="demand" dpr={[1, 1.75]} camera={{ position: [...VIEWS[view].eye], fov: VIEWS[view].fov, near: 1, far: 400 }} role="img" aria-label={label} fallback={null}>
      <color attach="background" args={['#c9d3ce']} />
      <Viewer still={still} view={view} />
      <Sunlight />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#cfd6d2" roughness={1} />
      </mesh>
      {INITIAL_BUILDINGS.map((b) => <House key={b.id} building={b} />)}
      <SampleRoof />
    </Canvas>
  );
}
