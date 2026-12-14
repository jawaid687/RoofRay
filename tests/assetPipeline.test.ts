/** Blender assets: the exported GLB files match the manifest and fit inside the analysis boxes. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { buildNeighborhoodOccluders } from '../src/simulation/shadowRaycaster';
import { ASSETS, OBSTACLE_ASSETS, placeOnRoof, TREE_VARIANTS, type AssetId } from '../src/three/assets/manifest';
import { TREE_TRUNK_RADIUS } from '../src/three/streetLayout';

/** Exported positions are 32-bit floats, so compare to 0.1 mm. */
const EPS = 1e-4;
const near = (a: number, b: number) => Math.abs(a - b) < EPS;

function readGlb(path: string) {
  const buf = readFileSync(path);
  const json = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
  return { buf, json, magic: buf.toString('ascii', 0, 4), version: buf.readUInt32LE(4) };
}

/** Bounds of all primitives, or only those using one material. */
function bounds(json: any, material?: string) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let triangles = 0;
  for (const mesh of json.meshes)
    for (const p of mesh.primitives) {
      if (material && json.materials[p.material].name !== material) continue;
      const pos = json.accessors[p.attributes.POSITION];
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], pos.min[i]);
        max[i] = Math.max(max[i], pos.max[i]);
      }
      triangles += json.accessors[p.indices].count / 3;
    }
  return { min, max, triangles };
}

export function runAssetPipelineTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? '✅' : '❌'} ${name}`);
  };

  const ids = Object.keys(ASSETS) as AssetId[];
  assert(ids.join() === 'bldg_context_midrise,tree_street,tree_tall,tree_small,roof_hvac,roof_water_tank,roof_utility_room', 'Assets: the manifest lists the seven models');

  for (const id of ids) {
    const spec = ASSETS[id];
    const path = `public${spec.url}`;
    assert(spec.url === `/models/${id}.glb` && spec.version >= 1 && !!spec.licence && !!spec.source && existsSync(path), `Assets: ${id} has a file, version, licence and source`);
    if (!existsSync(path)) continue;
    const { buf, json, magic, version } = readGlb(path);
    assert(magic === 'glTF' && version === 2 && buf.length <= 100_000, `Assets: ${id} is a glTF 2 binary under 100 KB`);
    assert(!json.images && !json.textures && !json.extensionsRequired, `Assets: ${id} needs no textures or decoders`);
    assert(json.nodes.every((n: any) => !n.translation && !n.rotation && !n.scale && !n.matrix), `Assets: ${id} has its transforms applied`);
    const b = bounds(json);
    const [w, h, l] = spec.size;
    assert(
      near(b.min[0], -w / 2) && near(b.max[0], w / 2) && near(b.min[1], 0) && near(b.max[1], h) && near(b.min[2], -l / 2) && near(b.max[2], l / 2),
      `Assets: ${id} sits on its origin and fills exactly ${w} x ${h} x ${l} m`,
    );
    assert(b.triangles <= spec.maxTriangles && json.materials.length <= 4, `Assets: ${id} stays in its triangle and material budget`);
  }

  // Models share one material per name, so a name must mean the same thing in every file.
  const looks = new Map<string, Set<string>>();
  for (const id of ids)
    for (const m of readGlb(`public${ASSETS[id].url}`).json.materials) looks.set(m.name, (looks.get(m.name) ?? new Set()).add(JSON.stringify(m)));
  assert([...looks.values()].every((v) => v.size === 1), 'Assets: same-named materials are identical across models');
  assert([...looks.values()].every((v) => !JSON.parse([...v][0]).doubleSided), 'Assets: closed models draw one side only');

  // Same-radius cylinders would share their side faces and flicker.
  const tank = readGlb(`public${ASSETS.roof_water_tank.url}`).json;
  assert(bounds(tank, 'steel').max[0] - bounds(tank, 'tank').max[0] > 0.01, 'Assets: the tank bands stand proud of the tank wall');

  for (const id of TREE_VARIANTS) {
    if (!existsSync(`public${ASSETS[id].url}`)) {
      assert(false, `Assets: ${id} exists`);
      continue;
    }
    const { buf, json } = readGlb(`public${ASSETS[id].url}`);
    const trunk = bounds(json, 'bark');
    assert(Math.max(-trunk.min[0], trunk.max[0], -trunk.min[2], trunk.max[2]) <= TREE_TRUNK_RADIUS + EPS, `Assets: the ${id} trunk is no wider than the street layout allows`);
    // Furthest vertex from the trunk axis, so clearance holds at any rotation.
    const data = 20 + buf.readUInt32LE(12) + 8;
    let radius = 0;
    for (const p of json.meshes.flatMap((m: any) => m.primitives)) {
      const a = json.accessors[p.attributes.POSITION];
      const view = json.bufferViews[a.bufferView];
      for (let i = 0, at = data + (view.byteOffset ?? 0) + (a.byteOffset ?? 0); i < a.count; i++, at += view.byteStride ?? 12)
        radius = Math.max(radius, Math.hypot(buf.readFloatLE(at), buf.readFloatLE(at + 8)));
    }
    assert(radius <= ASSETS[id].canopyRadius && radius > ASSETS[id].canopyRadius - 0.1, `Assets: ${id} canopy radius ${radius.toFixed(2)} m matches the manifest`);
  }

  // The GLB loader must stay out of the first download.
  const loader = readFileSync('src/three/assets/AssetModel.tsx', 'utf8');
  // A static import of GltfModel, or useGLTF anywhere else, would pull it back in.
  const eager = (readdirSync('src', { recursive: true }) as string[])
    .map((f) => f.replace(/\\/g, '/'))
    .filter((f) => /\.tsx?$/.test(f) && !f.endsWith('assets/GltfModel.tsx'))
    .filter((f) => /useGLTF|GLTFLoader|^import (?!type)[^;]*GltfModel'/m.test(readFileSync(`src/${f}`, 'utf8')));
  assert(loader.includes('lazy(') && eager.length === 0, `Assets: the model loader is loaded on demand ${eager.join()}`);

  // Equipment on every real roof: the exported geometry, moved the way the scene places it,
  // fills the same box the shading engine uses.
  const corners = new Map<AssetId, { min: number[]; max: number[] }>();
  for (const id of Object.values(OBSTACLE_ASSETS))
    if (existsSync(`public${ASSETS[id].url}`)) corners.set(id, bounds(readGlb(`public${ASSETS[id].url}`).json));
  const misaligned: string[] = [];
  let placed = 0;
  let obstacles = 0;
  for (const building of INITIAL_BUILDINGS) {
    const boxes = buildNeighborhoodOccluders(INITIAL_BUILDINGS, building.id);
    for (const obs of building.roofObstacles) {
      const id = OBSTACLE_ASSETS[obs.type];
      if (id) obstacles++; // kinds without a model keep the built-in shape
      const b = id && corners.get(id);
      if (!b) continue;
      placed++;
      const box = boxes.find((o) => o.id === `target-obs-${obs.id}`)!;
      const { position, scale } = placeOnRoof(building, obs, id);
      const lo = b.min.map((v, i) => position[i] + v * scale[i]);
      const hi = b.max.map((v, i) => position[i] + v * scale[i]);
      const same = [box.minX, box.minY, box.minZ].every((v, i) => near(lo[i], v)) && [box.maxX, box.maxY, box.maxZ].every((v, i) => near(hi[i], v));
      if (!same) misaligned.push(obs.id);
    }
  }
  assert(obstacles > 0 && placed === obstacles, `Assets: all ${obstacles} rooftop obstacles have a model (${placed})`);
  assert(placed > 0 && misaligned.length === 0, `Assets: every rooftop model matches its shading box ${misaligned.join()}`);

  const roof = readFileSync('src/three/BuildingMesh.tsx', 'utf8');
  assert(
    /<AssetModel id=\{assetId\} fallback=\{shape\}/.test(roof) && roof.includes('OBSTACLE_ASSETS[type]') && roof.includes('placeOnRoof('),
    'Assets: the app draws rooftop equipment from the models, with the old shapes as fallback',
  );

  assert(readFileSync('server/server.ts', 'utf8').includes("'.glb': 'model/gltf-binary'"), 'Assets: the Node server sends GLB with its content type');

  console.log(`\n📋 Asset pipeline tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
