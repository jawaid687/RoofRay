/**
 * The colony gate: two brick piers, a name board resting on their caps, a lantern on each face of a pier,
 * and two iron gates standing open into the colony. Drawing only: nothing here enters the shading model.
 */

/** A box by its middle and size, in metres. */
export interface Block { x: number; y: number; z: number; w: number; h: number; d: number }

/** One gate, hinged on a pier. Its parts are laid out from the hinge; `side` is the way it runs when shut. */
export interface GateLeaf { hinge: [number, number]; side: 1 | -1; turn: number; length: number; parts: Block[] }

const PIER = { size: 0.9, height: 3.6 };
const PLINTH = { size: 1.1, height: 0.4 };
const CAP = { size: 1.1, height: 0.18 };
const BOARD = { height: 1.1, depth: 0.22, frame: 0.07 };
const LANTERN = { size: 0.26, height: 0.38, y: 2.6 };
const LEAF = { height: 1.9, foot: 0.08, bar: 0.03, gap: 0.16, rail: 0.07, depth: 0.05, spike: 0.12 };
/** How far the gates stand open, in degrees from shut. */
const OPEN_DEG = 72;
/** The piers stand in line with the wall. */
const IN_WALL = 0.15;

/** Bars, rails and stiles of one gate, running `side` from the hinge along x. */
function leafParts(length: number, side: 1 | -1): Block[] {
  const at = (from: number, w: number) => side * (from + w / 2);
  const rail = (y: number): Block => ({ x: at(0, length), y, z: 0, w: length, h: LEAF.rail, d: LEAF.depth });
  const count = Math.floor((length - 2 * LEAF.bar) / LEAF.gap);
  const bars = Array.from({ length: count }, (_, i): Block => {
    const from = LEAF.bar + ((length - 2 * LEAF.bar) * (i + 0.5)) / count - LEAF.bar / 2;
    const h = LEAF.height - LEAF.foot + LEAF.spike;
    return { x: at(from, LEAF.bar), y: LEAF.foot + h / 2, z: 0, w: LEAF.bar, h, d: LEAF.bar };
  });
  const stile = (from: number): Block => ({ x: at(from, 0.06), y: LEAF.foot + (LEAF.height - LEAF.foot) / 2, z: 0, w: 0.06, h: LEAF.height - LEAF.foot, d: LEAF.depth });
  return [rail(LEAF.foot + 0.1), rail(LEAF.height * 0.55), rail(LEAF.height), stile(0), stile(length - 0.06), ...bars];
}

export function gateLayout(gate: { x: number; z: number; width: number }) {
  const z = gate.z - IN_WALL;
  const sides = [-1, 1] as const;
  const centre = (s: number) => gate.x + s * (gate.width / 2 + PIER.size / 2);
  const piers = sides.map((s): Block => ({ x: centre(s), y: PIER.height / 2, z, w: PIER.size, h: PIER.height, d: PIER.size }));
  const plinths = sides.map((s): Block => ({ x: centre(s), y: PLINTH.height / 2, z, w: PLINTH.size, h: PLINTH.height, d: PLINTH.size }));
  const caps = sides.map((s): Block => ({ x: centre(s), y: PIER.height + CAP.height / 2, z, w: CAP.size, h: CAP.height, d: CAP.size }));
  const span = gate.width + 2 * CAP.size;
  const sign: Block = { x: gate.x, y: PIER.height + CAP.height + BOARD.height / 2, z, w: span, h: BOARD.height, d: BOARD.depth };
  const frame: Block = { ...sign, w: span + 2 * BOARD.frame, h: BOARD.height + 2 * BOARD.frame, d: BOARD.depth - 0.06 };
  const lanterns = sides.flatMap((s) =>
    [1, -1].map((f): Block => ({ x: centre(s), y: LANTERN.y, z: z + f * (PIER.size / 2 + LANTERN.size / 2), w: LANTERN.size, h: LANTERN.height, d: LANTERN.size })),
  );
  const length = gate.width / 2 - 0.04;
  const turn = (OPEN_DEG * Math.PI) / 180;
  // Left gate runs east when shut and swings north (into the colony, -Z); the right one mirrors it
  const leaves = sides.map((s): GateLeaf => {
    const side = (-s) as 1 | -1;
    return { hinge: [gate.x + s * (gate.width / 2), z], side, turn: side * turn, length, parts: leafParts(length, side) };
  });
  return { piers, plinths, caps, sign, frame, lanterns, leaves };
}
