/**
 * Procedural, purely visual assets for the 3D digital twin: canvas textures and shared materials.
 *
 * Nothing here feeds the simulation. Geometry that matters physically (roof, parapets, obstacles,
 * panel dimensions and orientation) stays driven by the store and src/simulation; these assets only
 * change how that geometry looks. Textures and materials are created once and shared, so adding
 * panels or buildings adds no new GPU textures or shader programs.
 */

import * as THREE from 'three';
import type { Facade } from './buildingStyles';

const textureCache = new Map<string, THREE.CanvasTexture>();

function canvasTexture(key: string, size: [number, number], draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture | null {
  const cached = textureCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size[0];
  canvas.height = size[1];
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, size[0], size[1]);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, tex);
  return tex;
}

/** Deterministic pseudo-random noise so textures look identical on every load. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * One facade bay: 3 m wide x 3.2 m storey. Light-neutral so the building's own colour tints it.
 * Glazed ribbon window, spandrel band and a subtle mullion.
 */
export function getFacadeBayTexture(): THREE.CanvasTexture | null {
  // Pale sky-blue glazing, so the ribbon windows do not read as dark strips
  const [top, middle, bottom] = ['#dce9e4', '#c2d6cf', '#abc3bb'];
  return canvasTexture('facade-bay', [256, 256], (ctx, w, h) => {
    const rnd = seeded(7);
    ctx.fillStyle = '#e2ddd2';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const v = 200 + Math.floor(rnd() * 40);
      ctx.fillStyle = `rgba(${v + 4},${v},${v - 6},0.25)`;
      ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
    // Floor slab / spandrel band
    ctx.fillStyle = '#c6c0b2';
    ctx.fillRect(0, h - 34, w, 34);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, h - 34, w, 3);
    // Window opening (dark reflective glass with a sky gradient)
    const wx = 26, wy = 46, ww = w - 52, wh = h - 104;
    ctx.fillStyle = '#99948a';
    ctx.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
    const glass = ctx.createLinearGradient(0, wy, 0, wy + wh);
    glass.addColorStop(0, top);
    glass.addColorStop(0.55, middle);
    glass.addColorStop(1, bottom);
    ctx.fillStyle = glass;
    ctx.fillRect(wx, wy, ww, wh);
    // Mullion and transom
    ctx.fillStyle = '#a9a497';
    ctx.fillRect(w / 2 - 3, wy, 6, wh);
    ctx.fillRect(wx, wy + wh * 0.72, ww, 4);
    // Glass reflection streak
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(wx + 12, wy + wh);
    ctx.lineTo(wx + 52, wy);
    ctx.lineTo(wx + 80, wy);
    ctx.lineTo(wx + 40, wy + wh);
    ctx.fill();
  });
}

interface PunchedWall {
  wall: string;
  /** Speckle strength, 0 to 1. */
  grain: number;
  frame: string;
  glass: [string, string];
  /** Window as shares of the tile: left, top, width, height. */
  opening: [number, number, number, number];
  before?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  after?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

function drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frame: string, [top, bottom]: [string, string]) {
  ctx.fillStyle = frame;
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  const glass = ctx.createLinearGradient(0, y, 0, y + h);
  glass.addColorStop(0, top);
  glass.addColorStop(1, bottom);
  ctx.fillStyle = glass;
  ctx.fillRect(x, y, w, h);
}

const WALLS: Record<Exclude<Facade, 'concrete' | 'glass' | 'terrace'>, PunchedWall> = {
  plaster: {
    wall: '#ead9b9', grain: 0.5, frame: '#fbf8f0', glass: ['#b9d0d6', '#7f9ba3'], opening: [0.27, 0.2, 0.46, 0.56],
    after: (ctx, w, h) => {
      ctx.fillStyle = '#fbf8f0';
      ctx.fillRect(w / 2 - 3, h * 0.2, 6, h * 0.56);
      ctx.fillStyle = '#c9b48d';
      ctx.fillRect(w * 0.23, h * 0.79, w * 0.54, 8);
    },
  },
  brick: {
    wall: '#a4553f', grain: 0, frame: '#ece7dc', glass: ['#a9c0c8', '#6b848d'], opening: [0.25, 0.2, 0.5, 0.52],
    before: (ctx, w, h) => {
      const rnd = seeded(23);
      ctx.fillStyle = '#c8b5a4';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 32; row++) {
        for (let i = -1; i < 12; i++) {
          const v = rnd() * 34;
          ctx.fillStyle = `rgb(${150 + v},${72 + v * 0.7},${54 + v * 0.6})`;
          ctx.fillRect(i * (w / 11) + (row % 2 ? w / 22 : 0), row * (h / 32), w / 11 - 1.5, h / 32 - 1.5);
        }
      }
    },
    after: (ctx, w, h) => {
      ctx.fillStyle = '#ece7dc';
      ctx.fillRect(w / 2 - 3, h * 0.2, 6, h * 0.52);
      ctx.fillStyle = '#d9d0c0';
      ctx.fillRect(w * 0.2, h * 0.75, w * 0.6, 9);
    },
  },
  panel: {
    wall: '#5c676d', grain: 0.15, frame: '#333b40', glass: ['#b4d3dc', '#6f97a5'], opening: [0.06, 0.24, 0.88, 0.5],
    after: (ctx, w, h) => {
      ctx.fillStyle = 'rgba(20,28,32,0.5)';
      for (const x of [0, w / 2]) ctx.fillRect(x, 0, 2, h);
      ctx.fillRect(0, 0, w, 2);
      ctx.fillStyle = '#333b40';
      for (const x of [0.35, 0.65]) ctx.fillRect(w * x - 2, h * 0.24, 4, h * 0.5);
    },
  },
  stone: {
    wall: '#dccfb2', grain: 0.6, frame: '#f3ecda', glass: ['#93abb1', '#55707a'], opening: [0.3, 0.3, 0.4, 0.5],
    before: (ctx, w, h) => {
      ctx.fillStyle = 'rgba(120,100,70,0.22)';
      for (let row = 0; row < 12; row++) {
        ctx.fillRect(0, (row * h) / 12, w, 1.5);
        for (let i = 0; i < 3; i++) ctx.fillRect(((i + (row % 2 ? 0.5 : 0)) * w) / 3, (row * h) / 12, 1.5, h / 12);
      }
    },
    after: (ctx, w, h) => {
      // Round head over a tall window. The tile is taller than wide, so the arc is flattened to match
      ctx.save();
      ctx.translate(w / 2, h * 0.3);
      ctx.scale(1, 0.36);
      ctx.fillStyle = '#f3ecda';
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.2 + 6, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#93abb1';
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.2, Math.PI, 0);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#93abb1';
      ctx.fillRect(w * 0.3, h * 0.3 - 7, w * 0.4, 9);
      ctx.fillStyle = '#f3ecda';
      ctx.fillRect(w / 2 - 3, h * 0.24, 6, h * 0.56);
      for (const y of [0.42, 0.54, 0.67]) ctx.fillRect(w * 0.3, h * y, w * 0.4, 3);
    },
  },
  clinic: {
    wall: '#f3f4f0', grain: 0.12, frame: '#dfe4e2', glass: ['#b5d6d6', '#7eaaad'], opening: [0, 0.28, 1, 0.42],
    after: (ctx, w, h) => {
      ctx.fillStyle = '#3f8f88';
      ctx.fillRect(0, h * 0.86, w, h * 0.09);
      ctx.fillStyle = '#e6ebe9';
      for (const x of [0, 0.5]) ctx.fillRect(w * x - 3, h * 0.28, 6, h * 0.42);
    },
  },
};

/** One tile of a solar building's wall, in its own finished colours. */
export function getFacadeTexture(facade: Facade): THREE.CanvasTexture | null {
  if (facade === 'concrete') return getFacadeBayTexture();
  if (facade === 'glass') {
    // Curtain wall: glass from floor to floor, each pane catching the sky a little differently
    return canvasTexture('facade-glass', [256, 256], (ctx, w, h) => {
      const rnd = seeded(31);
      for (let col = 0; col < 2; col++) {
        for (let row = 0; row < 2; row++) {
          const v = rnd() * 22;
          const g = ctx.createLinearGradient(0, (row * h) / 2, w / 2, ((row + 1) * h) / 2);
          g.addColorStop(0, `rgb(${172 + v},${198 + v},${204 + v})`);
          g.addColorStop(1, `rgb(${122 + v},${152 + v},${162 + v})`);
          ctx.fillStyle = g;
          ctx.fillRect((col * w) / 2, (row * h) / 2, w / 2, h / 2);
        }
      }
      ctx.fillStyle = '#6d8088';
      ctx.fillRect(0, h * 0.84, w, h * 0.16);
      ctx.fillStyle = '#c4ced1';
      for (const x of [0, w / 2]) ctx.fillRect(x, 0, 4, h);
      ctx.fillRect(0, h * 0.84, w, 4);
      ctx.fillRect(0, h - 3, w, 3);
    });
  }
  if (facade === 'terrace') {
    // Three homes side by side, each painted its own colour, two floors in one tile
    return canvasTexture('facade-terrace', [768, 384], (ctx, w, h) => {
      const home = w / 3;
      ['#c98f6b', '#e8dcc0', '#8fa9a0'].forEach((colour, i) => {
        const x = i * home;
        ctx.fillStyle = colour;
        ctx.fillRect(x, 0, home, h);
        ctx.fillStyle = 'rgba(0,0,0,0.07)';
        for (let y = 0; y < h; y += 12) ctx.fillRect(x, y, home, 2);
        const glass: [string, string] = ['#b9d0d6', '#7f9ba3'];
        for (const at of [0.18, 0.6]) drawWindow(ctx, x + home * at, h * 0.14, home * 0.22, h * 0.22, '#fbf8f0', glass);
        drawWindow(ctx, x + home * 0.52, h * 0.6, home * 0.36, h * 0.2, '#fbf8f0', glass);
        ctx.fillStyle = '#fbf8f0';
        ctx.fillRect(x + home * 0.12, h * 0.66, home * 0.22, h * 0.34);
        ctx.fillStyle = ['#2f5a55', '#7d3b2c', '#4a3a2c'][i];
        ctx.fillRect(x + home * 0.145, h * 0.68, home * 0.17, h * 0.32);
      });
    });
  }
  const { wall, grain, frame, glass, opening, before, after } = WALLS[facade];
  return canvasTexture(`facade-${facade}`, [256, 256], (ctx, w, h) => {
    const rnd = seeded(7);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);
    before?.(ctx, w, h);
    for (let i = 0; i < 900 * grain; i++) {
      ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(70,50,20,0.08)';
      ctx.fillRect(rnd() * w, rnd() * h, 3, 3);
    }
    drawWindow(ctx, w * opening[0], h * opening[1], w * opening[2], h * opening[3], frame, glass);
    after?.(ctx, w, h);
  });
}

/** Roof textures repeat every 2 m and are near white, so each house's own colour tints them. */
function roofTexture(key: string, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const tex = canvasTexture(key, [256, 256], draw);
  tex?.repeat.set(0.5, 0.5);
  return tex;
}

/** Overlapping courses of roof tiles. */
export const getRoofTileTexture = () =>
  roofTexture('roof-tile', (ctx, w, h) => {
    const rnd = seeded(17);
    const rows = 6;
    const cols = 8;
    for (let row = 0; row < rows; row++) {
      for (let i = -1; i <= cols; i++) {
        const v = 205 + Math.floor(rnd() * 45);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect((i + (row % 2 ? 0.5 : 0)) * (w / cols), row * (h / rows), w / cols - 2, h / rows);
      }
      const shade = ctx.createLinearGradient(0, row * (h / rows), 0, (row + 1) * (h / rows));
      shade.addColorStop(0, 'rgba(0,0,0,0.42)');
      shade.addColorStop(0.25, 'rgba(0,0,0,0)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, row * (h / rows), w, h / rows);
    }
  });

/** Corrugated sheet: ridges running down the slope. */
export const getTinTexture = () =>
  roofTexture('roof-tin', (ctx, w, h) => {
    const waves = 12;
    for (let x = 0; x < w; x++) {
      const v = Math.round(212 + 40 * Math.sin((x / w) * waves * Math.PI * 2));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 1, h);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 0, w, 2);
  });

/** Rooftop waterproofing membrane: 1 m tiles with welded seams. */
export function getRoofMembraneTexture(): THREE.CanvasTexture | null {
  return canvasTexture('roof-membrane', [128, 128], (ctx, w, h) => {
    const rnd = seeded(11);
    ctx.fillStyle = '#c3c9d0';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) {
      const v = 175 + Math.floor(rnd() * 50);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
    }
    ctx.fillStyle = 'rgba(70,80,95,0.35)';
    ctx.fillRect(0, 0, w, 2);
    ctx.fillRect(0, 0, 2, h);
  });
}

/**
 * Monocrystalline module face: a grid of dark cells with thin busbars, silver gaps between cells.
 * `cols` runs along the texture's U (scene X of the panel), `rows` along V (scene Z).
 */
export function getPvCellTexture(cols: number, rows: number): THREE.CanvasTexture | null {
  const pxPerCell = 40;
  return canvasTexture(`pv-${cols}x${rows}`, [cols * pxPerCell, rows * pxPerCell], (ctx, w, h) => {
    ctx.fillStyle = '#4a5566'; // backsheet visible in the narrow cell gaps
    ctx.fillRect(0, 0, w, h);
    const gap = 1.5;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const x = c * pxPerCell + gap;
        const y = r * pxPerCell + gap;
        const s = pxPerCell - gap * 2;
        const g = ctx.createLinearGradient(x, y, x + s, y + s);
        g.addColorStop(0, '#16243c');
        g.addColorStop(1, '#0a1220');
        ctx.fillStyle = g;
        // Monocrystalline cells have clipped corners
        const k = 5;
        ctx.beginPath();
        ctx.moveTo(x + k, y);
        ctx.lineTo(x + s - k, y);
        ctx.lineTo(x + s, y + k);
        ctx.lineTo(x + s, y + s - k);
        ctx.lineTo(x + s - k, y + s);
        ctx.lineTo(x + k, y + s);
        ctx.lineTo(x, y + s - k);
        ctx.lineTo(x, y + k);
        ctx.closePath();
        ctx.fill();
        // Busbars
        ctx.fillStyle = 'rgba(170,185,205,0.28)';
        for (let b = 1; b <= 3; b++) ctx.fillRect(x + (s * b) / 4 - 0.5, y, 1, s);
      }
    }
  });
}

// ----------------------------------------------------------------------------------------------
// Shared materials (one shader program each, reused by every panel / building)
// ----------------------------------------------------------------------------------------------

const pvGlassCache = new Map<string, THREE.MeshPhysicalMaterial>();

/** Dark anti-reflective PV glass; `lowExposure` adds a warm tint for panels below the exposure threshold. */
export function getPvGlassMaterial(orientation: 'portrait' | 'landscape', lowExposure: boolean): THREE.MeshPhysicalMaterial {
  const key = `${orientation}-${lowExposure ? 'low' : 'ok'}`;
  let mat = pvGlassCache.get(key);
  if (!mat) {
    mat = new THREE.MeshPhysicalMaterial({
      color: lowExposure ? '#ffb0a8' : '#ffffff',
      // Portrait modules: 6 cells across the short X side, 10 along Z. Landscape is the transpose.
      map: orientation === 'portrait' ? getPvCellTexture(6, 10) : getPvCellTexture(10, 6),
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      reflectivity: 0.5,
    });
    pvGlassCache.set(key, mat);
  }
  return mat;
}

export const PANEL_FRAME_MATERIAL = new THREE.MeshStandardMaterial({ color: '#b7c0ca', roughness: 0.32, metalness: 0.92 });
export const PANEL_FRAME_SELECTED_MATERIAL = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.3, metalness: 0.6, emissive: '#0ea5e9', emissiveIntensity: 0.35 });
export const PANEL_FRAME_LOW_MATERIAL = new THREE.MeshStandardMaterial({ color: '#f87171', roughness: 0.35, metalness: 0.7 });
export const RACKING_MATERIAL = new THREE.MeshStandardMaterial({ color: '#8d98a6', roughness: 0.42, metalness: 0.85 });

export const PARAPET_BODY_MATERIAL_PROPS = { color: '#8b877c', roughness: 0.82, metalness: 0.04 } as const;
export const PARAPET_COPING_MATERIAL_PROPS = { color: '#d8d5ca', roughness: 0.6, metalness: 0.08 } as const;
