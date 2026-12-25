import { useMemo, type ReactNode } from 'react';
import { openingFaces, openingOutline, type OpeningShape, type Point } from '../geometry';
import { blend } from '../palette';
import { sunAt, useSunClock } from '../sunClock';
import { Still, STILL_TIMES, type StillName } from './Still';

interface OpeningProps {
  shape: OpeningShape;
  /** How far the back edge appears shifted, as parts of 100 of the opening's width: the wall's thickness. */
  depth?: Point;
  /** Shaded and sunlit colours of the wall's inner faces. */
  faces?: readonly [string, string];
  className?: string;
  /** A still picture behind the opening. The wall is then lit by the sun in the picture. */
  still?: StillName;
  /** Or something live, lit by the page's sun. */
  children?: ReactNode;
}

/** A cut through a thick wall. Its inner faces are lit by the same sun as whatever lies behind it. */
export function Opening({ shape, depth = [-9, -5], faces = ['#5d6b66', '#fff3cf'], className = '', still, children }: OpeningProps) {
  const now = useSunClock((s) => (still ? null : s.moment.sun));
  const sun = useMemo(() => now ?? sunAt(...STILL_TIMES[still!]), [now, still]);
  const [dx, dy] = depth;
  const quads = useMemo(() => openingFaces(openingOutline(shape), [dx, dy], sun), [shape, dx, dy, sun]);
  const height = shape === 'arch' ? 130 : 100;
  const ribbon = useMemo(() => {
    const first = quads.findIndex(({ quad }, i) => quad[0] !== quads.at(i - 1)!.quad[1]);
    const run = [...quads.slice(first), ...quads.slice(0, first)].map(({ quad }) => quad);
    const last = run[run.length - 1];
    return [...run.map((q) => q[0]), last[1], last[2], ...run.map((q) => q[3]).reverse()].map(([x, y]) => `${x.toFixed(2)}% ${((y / height) * 100).toFixed(2)}%`).join();
  }, [quads, height]);
  return (
    <div className={`opening opening-${shape} ${className}`}>
      {still ? <Still name={still} /> : children}
      <svg className="opening-faces" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
        {quads.map(({ quad, light }, i) => {
          const colour = blend(faces[0], faces[1], Math.min(1, light * 1.15));
          return <polygon key={i} points={quad.map((p) => p.join()).join(' ')} fill={colour} stroke={colour} strokeWidth=".25" />;
        })}
      </svg>
      {/* Not an SVG pattern: with those, Chrome's GPU drawing turns whole tiles of the page black. */}
      <div className="opening-grain" style={{ clipPath: `polygon(${ribbon})` }} />
    </div>
  );
}
