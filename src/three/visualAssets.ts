/**
 * Procedural, purely visual assets for the 3D digital twin: canvas textures and shared materials.
 *
 * Nothing here feeds the simulation. Geometry that matters physically (roof, parapets, obstacles,
 * panel dimensions and orientation) stays driven by the store and src/simulation; these assets only
 * change how that geometry looks. Textures and materials are created once and shared, so adding
 * panels or buildings adds no new GPU textures or shader programs.
 */

import * as THREE from 'three';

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
export function getFacadeBayTexture(light = false): THREE.CanvasTexture | null {
  // White theme: pale sky-blue glazing, so the ribbon windows do not read as dark strips
  const [top, middle, bottom] = light ? ['#dce9e4', '#c2d6cf', '#abc3bb'] : ['#66756e', '#35433d', '#232d29'];
  return canvasTexture(light ? 'facade-bay-light' : 'facade-bay', [256, 256], (ctx, w, h) => {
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
