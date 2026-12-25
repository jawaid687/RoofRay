/** Building variety is drawn, never counted: nothing added here may shade a roof the figures describe. */
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { buildHouseGeometry } from '../src/three/houseGeometry';
import { buildSuburb, ROOF_FORMS } from '../src/three/suburb';
import { buildingStyle, facadeTrim } from '../src/three/buildingStyles';
import { buildStreetLayout, footprint, type Rect } from '../src/three/streetLayout';

const overlaps = (a: Rect, b: Rect) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

export function runHousesTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };

  const lowestRoof = 7.5; // Meadowview Townhomes
  const { houses, trees } = buildSuburb(INITIAL_BUILDINGS);
  const { roads, sidewalks } = buildStreetLayout(INITIAL_BUILDINGS);
  const taken = [...Object.values(roads), ...Object.values(sidewalks), ...INITIAL_BUILDINGS.map(footprint)];

  assert(houses.length >= 16, `there is a neighbourhood of houses (${houses.length})`);
  assert(ROOF_FORMS.length >= 6 && ROOF_FORMS.every((form) => houses.some((h) => h.roof === form)), `every roof form is built: ${ROOF_FORMS.join(', ')}`);
  assert(houses.every((h) => !taken.some((r) => overlaps(h.lot, r))), 'no house stands on a road, a sidewalk or a building');
  assert(!houses.some((a, i) => houses.some((b, j) => i < j && overlaps(a.lot, b.lot))), 'no two houses overlap');
  assert(trees.every((t) => ![...taken, ...houses.map((h) => h.lot)].some((r) => t.x > r.minX && t.x < r.maxX && t.z > r.minZ && t.z < r.maxZ)), 'no garden tree stands in a house or on a road');

  // Measured on the drawn shapes, so chimneys, tanks and eaves count too
  let top = 0;
  let broken = 0;
  let outside = 0;
  for (const house of houses) {
    for (const part of Object.values(buildHouseGeometry([house]))) {
      const p = part.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        if (![p.getX(i), p.getY(i), p.getZ(i)].every(Number.isFinite)) broken++;
        top = Math.max(top, p.getY(i));
        if (p.getY(i) > 0.1 && (p.getX(i) < house.lot.minX - 0.01 || p.getX(i) > house.lot.maxX + 0.01 || p.getZ(i) < house.lot.minZ - 0.01 || p.getZ(i) > house.lot.maxZ + 0.01)) outside++;
      }
    }
  }
  assert(broken === 0 && top > 5, 'the house shapes are sound');
  assert(outside === 0, `each house stays on its own lot (${outside} points outside)`);
  assert(top < lowestRoof, `no house reaches the lowest solar roof, so none can shade one (${top.toFixed(2)} m)`);
  assert(JSON.stringify(buildSuburb(INITIAL_BUILDINGS)) === JSON.stringify({ houses, trees }), 'the neighbourhood is the same on every visit');

  assert(new Set(INITIAL_BUILDINGS.map((b) => buildingStyle(b).facade)).size >= 7, 'the solar buildings do not all look alike');
  const trims = INITIAL_BUILDINGS.map((b) => ({ b, trim: facadeTrim(b) }));
  assert(trims.every(({ b, trim }) => trim.every((t) => t.y + t.height / 2 <= b.height)), 'balconies and canopies stay below their own roof');
  assert(
    trims.every(({ b, trim }) => trim.every((t) => Math.abs(t.x) + t.width / 2 <= b.width / 2 + 0.95 && Math.abs(t.z) + t.length / 2 <= b.length / 2 + 0.95)),
    'and reach no more than 0.95 m out, clear of trees and sidewalks',
  );
  assert(INITIAL_BUILDINGS.every((b) => b.roofType === 'flat'), 'solar roofs stay flat, as the figures assume');

  console.log(`\nHouses Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
