/** The 3D surroundings follow the sun, never the website theme. */
import { readdirSync, readFileSync } from 'node:fs';
import { skyAt, SUN_PATH_RADIUS } from '../src/three/skyEnvironment';
import { sunPathVisible } from '../src/store/uiMode';
import { translations } from '../src/i18n/translations';
import { useSolarStore } from '../src/store/useSolarStore';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const brightness = (hex: string) => rgb(hex).reduce((a, b) => a + b, 0) / 3;

export function runSkyEnvironmentTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };

  const [dayR, , dayB] = rgb(skyAt(60).zenith);
  assert(dayB > dayR + 60, 'the day sky is blue');
  const [duskR, , duskB] = rgb(skyAt(0).horizon);
  assert(duskR > duskB + 60, 'the horizon is reddish at sunrise and sunset');
  assert(brightness(skyAt(-30).zenith) < 20 && brightness(skyAt(-30).horizon) < 45, 'the night sky is dark');

  assert(skyAt(10).stars === 0 && skyAt(0).stars === 0, 'no stars while the sun is up');
  assert(skyAt(-9).stars > 0 && skyAt(-9).stars < 1, 'stars come out during twilight');
  assert(skyAt(-20).stars === 1, 'all stars are out at night');

  assert(skyAt(0).sunIntensity === 0 && skyAt(-5).sunIntensity === 0, 'no direct sun below the horizon');
  assert(skyAt(60).sunIntensity > skyAt(10).sunIntensity, 'a higher sun is stronger');
  assert(skyAt(-20).moonIntensity > 0 && skyAt(20).moonIntensity === 0, 'moonlight only at night');

  let biggestStep = 0;
  for (let e = -90; e < 90; e += 0.25) {
    for (const key of ['zenith', 'horizon'] as const) {
      const a = rgb(skyAt(e)[key]);
      rgb(skyAt(e + 0.25)[key]).forEach((v, i) => (biggestStep = Math.max(biggestStep, Math.abs(v - a[i]))));
    }
  }
  assert(biggestStep <= 8, `the sky changes smoothly, without jumps (largest step ${biggestStep}/255)`);

  const sunDistance = Math.hypot(...useSolarStore.getState().sunState.lightPosition);
  assert(Math.abs(sunDistance - SUN_PATH_RADIUS) < 0.5, 'the sun sits on the drawn sun path');
  assert(!/ringGeometry/.test(readFileSync('src/three/SunPath.tsx', 'utf8')), 'one plain sun: no ringed marker beside it');

  assert(useSolarStore.getState().showSunPath === false, 'the sun path starts switched off');
  assert(sunPathVisible('advanced', true) && !sunPathVisible('advanced', false), 'Advanced can switch the sun path on');
  assert(!sunPathVisible('simple', true), 'Simple never shows the sun path, even if Advanced left it on');

  assert(translations.en.viewportControls.compassPoints.join() === 'N,E,S,W', 'the compass is one letter per direction');
  assert(translations.bn.viewportControls.compassPoints.join() === 'উ,পূ,দ,প', 'the compass is in Bangla too');

  const themed = readdirSync('src/three', { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.tsx?$/.test(f))
    .filter((f) => /s\.theme\b|classList|\bdark:/.test(readFileSync(`src/three/${f}`, 'utf8')));
  assert(themed.length === 0, `nothing in the 3D view reads the website theme ${themed.join(', ')}`);

  console.log(`\nSky Environment Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
