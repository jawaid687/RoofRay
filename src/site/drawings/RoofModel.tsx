import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { INITIAL_BUILDINGS } from '../../data/buildings';
import { COLONY_HOUSES, COLONY_TREES, crownOf, GROUNDS } from '../../data/colony';
import { getParapetWalls } from '../../simulation/parapets';
import { buildHouseGeometry } from '../../three/houseGeometry';
import type { Rect } from '../../three/streetLayout';
import type { Building } from '../../types';
import figures from '../figures.json';
import { noteShift } from '../geometry';
import { MATERIAL } from '../palette';
import { SAMPLE, SAMPLE_GRID, useSunClock } from '../sunClock';

type Size = [number, number, number];
const BRICK = new Set(['bldg-5', 'bldg-7', 'bldg-4', 'bldg-6']);

/** Where to stand and what to look at. The first is the live view; the others are for still pictures. */
export const VIEWS = {
  home: { eye: [-84, 76, 10], target: [-9, 6, 1], fov: 34 },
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

const HOUSE_COLOURS = { plain: '#dde2df', tile: MATERIAL.brickLit, tin: '#93a39d', glass: '#5f7d76' } as const;

/** Rectangles or crowns of one colour, drawn together. */
function Many({ places, colour, children }: { places: THREE.Matrix4[]; colour: string; children: ReactNode }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    places.forEach((m, i) => mesh.current!.setMatrixAt(i, m));
    mesh.current!.instanceMatrix.needsUpdate = true;
    mesh.current!.computeBoundingSphere();
  }, [places]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, places.length]} castShadow receiveShadow>
      {children}
      <meshStandardMaterial color={colour} roughness={0.95} />
    </instancedMesh>
  );
}
const slabs = (rects: readonly Rect[], top: number) =>
  rects.map((r) => new THREE.Matrix4().makeScale(r.maxX - r.minX, top, r.maxZ - r.minZ).setPosition((r.minX + r.maxX) / 2, top / 2, (r.minZ + r.maxZ) / 2));

/** The rest of the colony, from the planner's own plan: houses, trees, roads, hedges and the wall. */
function Colony() {
  const houses = useMemo(() => buildHouseGeometry(COLONY_HOUSES), []);
  useEffect(() => () => Object.values(houses).forEach((g) => g.dispose()), [houses]);
  const { roads, walls, low, crowns, trunks } = useMemo(() => {
    const trees = COLONY_TREES.map(crownOf);
    return {
      roads: slabs([...Object.values(GROUNDS.roads), GROUNDS.entry], 0.04),
      walls: slabs(GROUNDS.walls, 1.5),
      low: slabs(GROUNDS.hedges, 0.8),
      crowns: trees.map((t) => new THREE.Matrix4().makeScale(t.radius, t.halfHeight, t.radius).setPosition(t.x, t.y, t.z)),
      trunks: trees.map((t) => new THREE.Matrix4().makeScale(0.3, t.y, 0.3).setPosition(t.x, t.y / 2, t.z)),
    };
  }, []);
  return (
    <group>
      {(Object.keys(HOUSE_COLOURS) as (keyof typeof HOUSE_COLOURS)[]).map((part) => (
        <mesh key={part} geometry={houses[part]} castShadow receiveShadow>
          <meshStandardMaterial color={HOUSE_COLOURS[part]} roughness={0.95} shadowSide={THREE.DoubleSide} />
        </mesh>
      ))}
      <Many places={roads} colour="#aab5b0"><boxGeometry /></Many>
      <Many places={walls} colour={MATERIAL.marble}><boxGeometry /></Many>
      <Many places={low} colour="#4f7d6f"><boxGeometry /></Many>
      <Many places={crowns} colour={MATERIAL.lake}><icosahedronGeometry args={[1, 1]} /></Many>
      <Many places={trunks} colour="#6d5a4c"><boxGeometry /></Many>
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
      <directionalLight ref={light} position={[sun[0] * 120, sun[1] * 120, sun[2] * 120]} color={colour} intensity={3.6 * strength} castShadow shadow-mapSize={[3072, 3072]} shadow-bias={-0.0004} shadow-normalBias={0.06}>
        <orthographicCamera attach="shadow-camera" args={[-86, 86, 86, -86, 1, 300]} />
      </directionalLight>
    </>
  );
}

/** Stands a little to the side of the opening as the pointer moves, so the depth of the model reads. */
function Viewer({ still, view, aside }: { still: boolean; view: View; aside: boolean }) {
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
  // Beside text, the roof stands right of the middle; the scene still fills the whole width.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    if (aside && size.width > 960) cam.setViewOffset(size.width, size.height, -size.width * 0.2, 0, size.width, size.height);
    else cam.clearViewOffset();
    invalidate();
  }, [camera, aside, size, invalidate]);
  useFrame(() => {
    const wanted = eye.clone().add(new THREE.Vector3(aim.current.x * 5, -aim.current.y * 6, aim.current.x * 10));
    const far = camera.position.distanceTo(wanted);
    camera.position.lerp(wanted, far > 40 || still ? 1 : 0.08);
    camera.lookAt(target);
    if (far > 0.02 && !still) invalidate();
  });
  return null;
}

export interface Note { id: string; text: string }

/** Keeps each note over the far edge of its roof as the camera moves, and inside the screen. */
function PinNotes({ notes, marks }: { notes: Note[]; marks: RefObject<(HTMLDivElement | null)[]> }) {
  const at = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    notes.forEach(({ id }, i) => {
      const b = INITIAL_BUILDINGS.find((x) => x.id === id)!;
      at.set(b.position[0] + b.width / 2 - 1, b.height + 0.5, b.position[2]).project(camera);
      const mark = marks.current[i];
      if (!mark) return;
      const x = ((at.x + 1) / 2) * size.width;
      const note = mark.firstElementChild as HTMLElement;
      note.style.left = `${noteShift(x, note.offsetWidth, size.width)}px`;
      Object.assign(mark.style, { transform: `translate(${x}px, ${((1 - at.y) / 2) * size.height}px)`, visibility: 'visible' });
    });
  });
  return null;
}

interface RoofModelProps {
  still: boolean;
  label: string;
  view?: View;
  /** Stands beside text: keep the roof to the right. */
  aside?: boolean;
  notes?: Note[];
}

export default function RoofModel({ still, label, view = 'roof', aside = false, notes = [] }: RoofModelProps) {
  const marks = useRef<(HTMLDivElement | null)[]>([]);
  return (
    <>
    <Canvas shadows frameloop="demand" dpr={[1, 1.75]} camera={{ position: [...VIEWS[view].eye], fov: VIEWS[view].fov, near: 1, far: 400 }} role="img" aria-label={label} fallback={null}>
      <color attach="background" args={['#c9d3ce']} />
      <Viewer still={still} view={view} aside={aside} />
      <Sunlight />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#cfd6d2" roughness={1} />
      </mesh>
      {INITIAL_BUILDINGS.map((b) => <House key={b.id} building={b} />)}
      <Colony />
      <SampleRoof />
      <PinNotes notes={notes} marks={marks} />
    </Canvas>
    {notes.map(({ id, text }, i) => <div key={id} ref={(el) => { marks.current[i] = el; }} className={`pin pin-${id}`}><p>{text}</p></div>)}
    </>
  );
}
