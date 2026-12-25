import { INITIAL_BUILDINGS } from '../../data/buildings';
import { COLONY_HOUSES } from '../../data/colony';

const [WEST, SOUTH] = [-64, 74];
const WIDTH = 132;

/** The colony's true outline to one scale: seen from the west on the left half, from the south on the right. */
export function Skyline() {
  const sides = [
    { from: WEST, at: (_x: number, z: number) => z, span: (_w: number, l: number) => l, shift: 0 },
    { from: -SOUTH + 8, at: (x: number) => x, span: (w: number) => w, shift: WIDTH },
  ];
  return (
    <svg className="skyline" viewBox={`0 -31 ${WIDTH * 2} 31`} aria-hidden="true">
      {sides.map(({ from, at, span, shift }) => (
        <g key={shift} transform={`translate(${shift - from} 0)`}>
          {INITIAL_BUILDINGS.map((b) => {
            const [mid, half] = [at(b.position[0], b.position[2]), span(b.width, b.length) / 2];
            const floors = Math.floor(b.height / 3.2);
            return (
              <g key={b.id}>
                <rect x={mid - half} y={-b.height} width={half * 2} height={b.height} className="skyline-block" />
                {b.roofObstacles.map((o) => <rect key={o.id} x={mid + at(o.relX, o.relZ) - span(o.width, o.length) / 2} y={-b.height - o.height} width={span(o.width, o.length)} height={o.height} className="skyline-block" />)}
                {Array.from({ length: floors }, (_, i) => <path key={i} d={`M${mid - half + 1} ${-(i + 0.6) * (b.height / floors)}H${mid + half - 1}`} className="skyline-floor" />)}
              </g>
            );
          })}
          {COLONY_HOUSES.map(({ building: b, wallHeight, rise }) => {
            const [mid, half] = [at(b.position[0], b.position[2]), span(b.width, b.length) / 2];
            return <path key={b.id} d={`M${mid - half} 0V${-wallHeight}L${mid - half * 0.35} ${-wallHeight - rise}H${mid + half * 0.35}L${mid + half} ${-wallHeight}V0Z`} className="skyline-house" />;
          })}
        </g>
      ))}
    </svg>
  );
}
