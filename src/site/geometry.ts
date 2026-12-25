/** Flat geometry for the site's drawings. Plan axes follow the app: x is east, z is south, y is up. */
export type Point = readonly [number, number];
export type Vector = readonly [number, number, number];

export interface Box {
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
}

function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** Outline, on the ground, of a box and its shadow. Empty when the sun is down. Low sun is capped at 6 times the height. */
export function shadowOutline({ x, z, width, length, height }: Box, sun: Vector): Point[] {
  if (sun[1] <= 0.01) return [];
  const reach = Math.min(1 / sun[1], 6 / Math.hypot(sun[0], sun[2])) * height;
  const [dx, dz] = [-sun[0] * reach, -sun[2] * reach];
  const corners: Point[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (a * width) / 2, z + (b * length) / 2]);
  return hull([...corners, ...corners.map(([a, b]): Point => [a + dx, b + dz])]);
}

/** The same shadow where it falls on a flat roof `roof` metres up. Empty when the box is no taller. */
export const shadowOnRoof = (box: Box, roof: number, sun: Vector): Point[] =>
  box.height > roof ? shadowOutline({ ...box, height: box.height - roof }, sun) : [];

export type OpeningShape = 'circle' | 'triangle' | 'arch';

/** An opening's edge as points clockwise on screen, in a 100-unit wide box. */
export function openingOutline(shape: OpeningShape): Point[] {
  if (shape === 'triangle') return [[50, 0], [100, 100], [0, 100]];
  const arc = (from: number, to: number, steps: number, cy: number): Point[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
      return [50 + 50 * Math.cos(a), cy + 50 * Math.sin(a)];
    });
  if (shape === 'circle') return arc(0, 360, 360, 50).slice(0, -1);
  return [...arc(180, 360, 180, 50), [100, 130], [0, 130]];
}

/**
 * The thick inner faces of an opening, as seen by someone standing to one side, each with how
 * directly the sun strikes it (0..1). `offset` is how far the back edge appears shifted.
 */
export function openingFaces(outline: Point[], offset: Point, sun: Vector) {
  return outline.flatMap((a, i) => {
    const b = outline[(i + 1) % outline.length];
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    const size = Math.hypot(ex, ey);
    const [nx, ny] = [-ey / size, ex / size]; // towards the middle of the opening
    if (nx * offset[0] + ny * offset[1] <= 0) return []; // turned away from the viewer
    const light = sun[1] > 0 ? Math.max(0, nx * sun[0] - ny * sun[1]) : 0;
    const quad: Point[] = [a, b, [b[0] + offset[0], b[1] + offset[1]], [a[0] + offset[0], a[1] + offset[1]]];
    return [{ quad, light }];
  });
}

/** How far to move a note `width` wide, pinned at `x`, so that it ends a little before the screen does. */
export function noteShift(x: number, width: number, screen: number): number {
  return Math.min(0, screen - 16 - width - x);
}
