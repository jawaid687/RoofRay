/** The sun player shades its timeline by the sun's height, so the shading must agree with the sun model. */
import { readFileSync } from 'node:fs';
import { calculateNOAASunPosition } from '../src/simulation/sunPosition';
import { clockHours, sunElevationAt } from '../src/components/layout/sunTrack';

export function runSunTrackTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };

  const places = [
    { name: 'Dhaka', latitude: 23.8103, longitude: 90.4125, timezone: 'Asia/Dhaka' },
    { name: 'London', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London' },
    { name: 'Sydney', latitude: -33.8688, longitude: 151.2093, timezone: 'Australia/Sydney' },
  ];
  for (const { name, ...place } of places) {
    let worst = 0;
    for (const month of [3, 6, 12]) {
      const at = (time: number) => calculateNOAASunPosition({ ...place, date: { year: 2026, month, day: 21 }, time });
      const day = at(12);
      for (let hour = 0; hour <= 23; hour++) {
        const drawn = sunElevationAt(hour, { declinationDeg: Math.round(day.declinationDeg * 2) / 2, noon: day.solarNoon.localTimeFormatted }, place.latitude);
        worst = Math.max(worst, Math.abs(drawn - at(hour).unrefractedElevationDeg));
      }
    }
    assert(worst < 0.75, `${name}: the drawn path stays within 0.75° of the sun model (worst ${worst.toFixed(2)}°)`);
  }
  assert(clockHours('05:15') === 5.25 && clockHours('18:48') === 18.8, 'Clock text becomes hours');

  const strip = readFileSync(new URL('../src/components/layout/SunTimeline.tsx', import.meta.url), 'utf8');
  assert(strip.includes('if (!frame.current) frame.current = requestAnimationFrame(send)'), 'Dragging sends at most one new time or date per screen frame');
  assert(/if \(frame\.current\) send\(\);\s+if \(resume\.current\) setPlaying\(true\)/.test(strip), 'Playback goes on from where the playhead was let go');
  assert(!/useSolarStore\(\(s\) => s\.(sunState|dateTime)\)/.test(strip), 'A moving sun redraws only what changed on the timelines');

  const card = readFileSync(new URL('../src/components/layout/ViewportControls.tsx', import.meta.url), 'utf8');
  assert(['t.viewportControls.shadowsLabel', 't.viewportControls.sunPathLabel', 't.viewportControls.compassLabel'].every((k) => card.includes(k)), 'The scene switches are named in words, not only icons');
  assert((card.match(/<SceneSwitch checked=\{/g) ?? []).length === 3 && card.includes('role="switch"') && card.includes('aria-checked={checked}'), 'Each scene switch says whether it is on');
  assert(!card.includes('text-slate-950'), 'The playing button uses the accent and its own text colour');

  console.log(`\nSun Track Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
