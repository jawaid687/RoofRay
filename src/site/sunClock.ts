/** One clock for the whole site: every opening, plan and model on a page is lit by this sun, over Dhaka. */
import { create } from 'zustand';
import { DEFAULT_CITY } from '../config/assumptions';
import { INITIAL_BUILDINGS } from '../data/buildings';
import { generateRoofGrid } from '../simulation/roofGrid';
import { calculateLiveShading } from '../simulation/shadowRaycaster';
import { calculateNOAASunPosition, getSunVector } from '../simulation/sunPosition';
import type { Vector } from './geometry';
import { prefersStill } from './motion';

export type Season = 'december' | 'june';
const DATES = { december: { year: 2026, month: 12, day: 21 }, june: { year: 2026, month: 6, day: 21 } };

export const SAMPLE = INITIAL_BUILDINGS.find((b) => b.id === 'bldg-3')!;
const GRID = generateRoofGrid(SAMPLE);
export const SAMPLE_GRID = GRID;

export interface SunMoment {
  /** Minutes after midnight, in Dhaka. */
  minutes: number;
  season: Season;
  sunrise: number;
  sunset: number;
  height: number;
  sun: Vector;
  /** Which cells of the sample roof have direct sun, and their share of the open cells. */
  lit: readonly boolean[];
  litPercent: number;
}

const minutesOf = (time: string | undefined, fallback: number) => {
  const m = /(\d+):(\d+)/.exec(time ?? '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : fallback;
};

/** Where the sun stands over Dhaka, without the shade check. */
export function sunAt(minutes: number, season: Season): Vector {
  const { latitude, longitude, timezone } = DEFAULT_CITY;
  const { azimuthDeg, elevationDeg } = calculateNOAASunPosition({ latitude, longitude, timezone, date: DATES[season], time: minutes / 60 });
  return getSunVector(azimuthDeg, elevationDeg);
}

export function momentAt(minutes: number, season: Season): SunMoment {
  const { latitude, longitude, timezone } = DEFAULT_CITY;
  const state = calculateNOAASunPosition({ latitude, longitude, timezone, date: DATES[season], time: minutes / 60 });
  const sun = getSunVector(state.azimuthDeg, state.elevationDeg);
  const shading = calculateLiveShading(SAMPLE, INITIAL_BUILDINGS, GRID.cells, sun);
  return {
    minutes,
    season,
    sunrise: minutesOf(state.sunrise?.localTimeFormatted, 360),
    sunset: minutesOf(state.sunset?.localTimeFormatted, 1080),
    height: state.elevationDeg,
    sun,
    lit: shading.cellShading,
    litPercent: Math.round(shading.litRatio * 100),
  };
}

interface SunClock {
  /** The front page's day runs by itself until someone takes the sun or presses pause. */
  playing: boolean;
  setPlaying: (playing: boolean) => void;
  moment: SunMoment;
  setMinutes: (minutes: number) => void;
  setSeason: (season: Season) => void;
}

/** What a page shows before anyone moves the sun. */
export const OPENING: [number, Season] = [14 * 60 + 30, 'december'];

export const useSunClock = create<SunClock>((set, get) => ({
  playing: true,
  setPlaying: (playing) => set({ playing }),
  moment: momentAt(...OPENING),
  setMinutes: (minutes) => set({ moment: momentAt(minutes, get().moment.season) }),
  setSeason: (season) => {
    const { sunrise, sunset } = momentAt(720, season);
    set({ moment: momentAt(Math.min(Math.max(get().moment.minutes, sunrise), sunset), season) });
  },
}));

/** One day, sunrise to sunset, on the front page. */
const DAY_MS = 24_000;
const DAYLIGHT = Object.fromEntries((['december', 'june'] as Season[]).map((s) => {
  const { sunrise, sunset } = momentAt(720, s);
  return [s, [sunrise, sunset]];
})) as Record<Season, [number, number]>;

/** The playing day `elapsed` milliseconds on. After sunset comes sunrise on the other day of the year. */
export function nextMinute(minutes: number, season: Season, elapsed: number): { minutes: number; season: Season } {
  const [sunrise, sunset] = DAYLIGHT[season];
  const next = minutes + ((sunset - sunrise) * elapsed) / DAY_MS;
  if (next < sunset) return { minutes: next, season };
  const other: Season = season === 'december' ? 'june' : 'december';
  return { minutes: DAYLIGHT[other][0], season: other };
}

let sweep = 0;
/** Runs the sun to noon on a day: at once when motion is reduced. */
export function showNoon(season: Season) {
  cancelAnimationFrame(sweep);
  const clock = useSunClock.getState();
  clock.setSeason(season);
  if (prefersStill()) return clock.setMinutes(720);
  const from = useSunClock.getState().moment.minutes;
  let began = 0;
  const step = (now: number) => {
    began ||= now;
    const p = Math.min(1, (now - began) / 1100);
    useSunClock.getState().setMinutes(Math.round(from + (720 - from) * (1 - (1 - p) ** 4)));
    if (p < 1) sweep = requestAnimationFrame(step);
  };
  sweep = requestAnimationFrame(step);
}
