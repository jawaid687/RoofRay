/**
 * How the 3D surroundings look for a given sun elevation: sky, stars, haze and light.
 * Visual only (nothing here feeds the simulation) and independent of the website theme.
 */

/** Distance of the drawn sun path, in metres: the same as the sun's, so the sun travels along it. */
export const SUN_PATH_RADIUS = 130;

export interface SkyLook {
  /** Sky straight up. */
  zenith: string;
  /** Sky at the horizon; also the distance haze. */
  horizon: string;
  /** Light scattered around the sun, and how strong it is (0 to 1). */
  glow: string;
  glowStrength: number;
  /** Share of full star brightness (0 to 1). */
  stars: number;
  sunColor: string;
  sunIntensity: number;
  moonIntensity: number;
  ambientIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
}

interface SkyKey extends Omit<SkyLook, 'sunIntensity'> {
  elevation: number;
}

/** Looks at fixed sun elevations, lowest first; the sky blends between neighbours. */
const KEYS: SkyKey[] = [
  { elevation: -18, zenith: '#040812', horizon: '#141d33', glow: '#1b2540', glowStrength: 0, stars: 1, sunColor: '#ff6a2b', moonIntensity: 0.9, ambientIntensity: 0.35, hemiSky: '#3b4f80', hemiGround: '#0b0f18', hemiIntensity: 1.1 },
  { elevation: -12, zenith: '#091126', horizon: '#26304f', glow: '#5a3a5c', glowStrength: 0.35, stars: 0.8, sunColor: '#ff6a2b', moonIntensity: 0.8, ambientIntensity: 0.35, hemiSky: '#43568a', hemiGround: '#10131d', hemiIntensity: 1.1 },
  { elevation: -6, zenith: '#1a2a55', horizon: '#79566f', glow: '#d2523a', glowStrength: 0.75, stars: 0.25, sunColor: '#ff6a2b', moonIntensity: 0.4, ambientIntensity: 0.38, hemiSky: '#6b6a9c', hemiGround: '#1f1c26', hemiIntensity: 1.15 },
  { elevation: -1, zenith: '#35528a', horizon: '#d98468', glow: '#ff5a2a', glowStrength: 1, stars: 0, sunColor: '#ff6a2b', moonIntensity: 0, ambientIntensity: 0.45, hemiSky: '#c39aa0', hemiGround: '#4a3f3c', hemiIntensity: 1.3 },
  { elevation: 5, zenith: '#4a7ab6', horizon: '#f0b68e', glow: '#ff9648', glowStrength: 0.95, stars: 0, sunColor: '#ff9a4d', moonIntensity: 0, ambientIntensity: 0.45, hemiSky: '#d9bfae', hemiGround: '#6b6055', hemiIntensity: 1.3 },
  { elevation: 14, zenith: '#478ccf', horizon: '#dcdfda', glow: '#ffdda6', glowStrength: 0.7, stars: 0, sunColor: '#ffd69a', moonIntensity: 0, ambientIntensity: 0.46, hemiSky: '#c6d8ea', hemiGround: '#7d7a6c', hemiIntensity: 1.35 },
  { elevation: 30, zenith: '#3a86d4', horizon: '#c2ddf0', glow: '#fff3d6', glowStrength: 0.5, stars: 0, sunColor: '#fff0cf', moonIntensity: 0, ambientIntensity: 0.5, hemiSky: '#bfdbfe', hemiGround: '#8a8a82', hemiIntensity: 1.45 },
  { elevation: 60, zenith: '#2f7dd0', horizon: '#b9d9f0', glow: '#fffaf0', glowStrength: 0.45, stars: 0, sunColor: '#fffaf0', moonIntensity: 0, ambientIntensity: 0.58, hemiSky: '#bfdbfe', hemiGround: '#8a8a82', hemiIntensity: 1.45 },
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function mixHex(a: string, b: string, t: number): string {
  const channel = (i: number) =>
    Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/** Beam strength: none below the horizon, a quick rise at sunrise, then with the sine of the elevation. */
function sunIntensityAt(elevationDeg: number): number {
  if (elevationDeg <= 0) return 0;
  const bySine = Math.sin((elevationDeg * Math.PI) / 180) * 3.2;
  return Math.max(bySine, 0.4 * Math.min(1, elevationDeg / 2));
}

export function skyAt(elevationDeg: number): SkyLook {
  const last = KEYS.length - 1;
  const e = Math.min(KEYS[last].elevation, Math.max(KEYS[0].elevation, elevationDeg));
  const i = Math.min(last - 1, Math.max(0, KEYS.findIndex((k) => k.elevation >= e) - 1));
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = (e - a.elevation) / (b.elevation - a.elevation);
  const colour = (key: 'zenith' | 'horizon' | 'glow' | 'sunColor' | 'hemiSky' | 'hemiGround') => mixHex(a[key], b[key], t);
  const amount = (key: 'glowStrength' | 'stars' | 'moonIntensity' | 'ambientIntensity' | 'hemiIntensity') => mix(a[key], b[key], t);

  return {
    zenith: colour('zenith'),
    horizon: colour('horizon'),
    glow: colour('glow'),
    glowStrength: amount('glowStrength'),
    stars: amount('stars'),
    sunColor: colour('sunColor'),
    sunIntensity: sunIntensityAt(elevationDeg),
    moonIntensity: amount('moonIntensity'),
    ambientIntensity: amount('ambientIntensity'),
    hemiSky: colour('hemiSky'),
    hemiGround: colour('hemiGround'),
    hemiIntensity: amount('hemiIntensity'),
  };
}
