/**
 * Panel yield hover card stays inside the 3D viewport and off the hovered panel (Phase 1 UX fix).
 */
import { readFileSync } from 'node:fs';
import { placeHoverCard } from '../src/three/panelYieldView';

export function runHoverCardPlacementTests() {
  console.log('🪧 Starting Hover Card Placement Tests...\n');
  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${detail ? `(${detail})` : ''}`);
      failed++;
    }
  }

  const mesh = readFileSync(new URL('../src/three/SolarPanelMesh.tsx', import.meta.url), 'utf8');
  assert(!/isHovered \?/.test(mesh) && mesh.includes('yieldViewEnabled && isHovered && !feedback'), 'A hovered panel stays where it is and only shows its data');

  const vp = { width: 1000, height: 600 };
  const card = { width: 190, height: 86 };
  const margin = 8;
  const inside = (p: { left: number; top: number }, v = vp) =>
    p.left >= margin - 1e-9 && p.top >= margin - 1e-9 && p.left + card.width <= v.width - margin + 1e-9 && p.top + card.height <= v.height - margin + 1e-9;
  const coversAnchor = (p: { left: number; top: number }, a: { x: number; y: number }) =>
    a.x >= p.left && a.x <= p.left + card.width && a.y >= p.top && a.y <= p.top + card.height;

  const anchors: Record<string, { x: number; y: number }> = {
    centre: { x: 500, y: 300 },
    top: { x: 500, y: 10 },
    bottom: { x: 500, y: 595 },
    left: { x: 4, y: 300 },
    right: { x: 996, y: 300 },
    'top-left corner': { x: 2, y: 2 },
    'top-right corner': { x: 998, y: 3 },
    'bottom-left corner': { x: 3, y: 598 },
    'bottom-right corner': { x: 997, y: 597 },
  };
  for (const [name, a] of Object.entries(anchors)) {
    const p = placeHoverCard(a, card, vp);
    assert(inside(p), `${name}: card fully inside the viewport (${p.side})`, JSON.stringify(p));
    assert(!coversAnchor(p, a), `${name}: card does not cover the hovered panel`, JSON.stringify(p));
  }
  assert(placeHoverCard(anchors.centre, card, vp).side === 'above', 'Centre: default placement is above the panel');
  assert(placeHoverCard(anchors.top, card, vp).side === 'below', 'Top edge: flips below the panel');

  // Very short viewport: neither above nor below fits, so it goes beside the panel
  const short = { width: 1000, height: 100 };
  const side = placeHoverCard({ x: 500, y: 50 }, card, short);
  assert(side.side === 'right' && !coversAnchor(side, { x: 500, y: 50 }), 'Short viewport: placed beside the panel');
  // Viewport smaller than the card: stays anchored at the top-left margin rather than off screen
  const tiny = placeHoverCard({ x: 50, y: 40 }, card, { width: 120, height: 60 });
  assert(tiny.left === margin && tiny.top === margin, 'Tiny viewport: clamped on screen at the margin');

  console.log(`\n========================================`);
  console.log(`Hover Card Placement Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
