/** Blender assets: the exported GLB files match the manifest and fit inside the analysis boxes. */
import { existsSync, readFileSync } from 'node:fs';
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { buildNeighborhoodOccluders, intersectRayBox } from '../src/simulation/shadowRaycaster';
import { ASSETS, placeOnRoof, type AssetId } from '../src/three/assets/manifest';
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
  assert(ids.join() === 'bldg_context_midrise,tree_street,roof_hvac,roof_water_tank', 'Assets: the manifest lists the four prototype models');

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

  if (existsSync(`public${ASSETS.tree_street.url}`)) {
    const trunk = bounds(readGlb(`public${ASSETS.tree_street.url}`).json, 'bark');
    assert(Math.max(-trunk.min[0], trunk.max[0], -trunk.min[2], trunk.max[2]) <= TREE_TRUNK_RADIUS + EPS, 'Assets: the tree trunk is no wider than the street layout allows');
  }

  // Equipment on a real roof: the fitted model fills the same box the shading engine uses.
  const apex = INITIAL_BUILDINGS.find((b) => b.id === 'bldg-3')!;
  const boxes = buildNeighborhoodOccluders(INITIAL_BUILDINGS, apex.id);
  for (const [obstacleId, assetId] of [['obs-3-2', 'roof_hvac'], ['obs-3-3', 'roof_water_tank']] as const) {
    const obs = apex.roofObstacles.find((o) => o.id === obstacleId)!;
    const box = boxes.find((o) => o.id === `target-obs-${obs.id}`)!;
    // The exported geometry, moved the way the scene places it.
    const { position, scale } = placeOnRoof(apex, obs, assetId);
    const b = bounds(readGlb(`public${ASSETS[assetId].url}`).json);
    const lo = b.min.map((v, i) => position[i] + v * scale[i]);
    const hi = b.max.map((v, i) => position[i] + v * scale[i]);
    assert(
      near(lo[0], box.minX) && near(hi[0], box.maxX) && near(lo[1], box.minY) && near(hi[1], box.maxY) && near(lo[2], box.minZ) && near(hi[2], box.maxZ),
      `Assets: ${assetId} placed on Apex matches its shading box`,
    );
    // A level ray from 3 m east, at half height, pointing west.
    assert(intersectRayBox(box.maxX + 3, (box.minY + box.maxY) / 2, (box.minZ + box.maxZ) / 2, -1, Infinity, Infinity, box), `Assets: the ${assetId} box blocks a ray aimed at it`);
  }

  assert(readFileSync('server/server.ts', 'utf8').includes("'.glb': 'model/gltf-binary'"), 'Assets: the Node server sends GLB with its content type');

  console.log(`\n📋 Asset pipeline tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
