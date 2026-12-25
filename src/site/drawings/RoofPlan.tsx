import { useState } from 'react';
import { ROOF_COLORS, scaleStart, shareColour } from '../../utils/roofColors';
import { getParapetThickness } from '../../simulation/parapets';
import figures from '../figures.json';
import { useSiteCopy } from '../content/useSiteCopy';
import { SAMPLE, useSunClock } from '../sunClock';

const { width: W, length: L, roofObstacles } = SAMPLE;
const { cols, cellShare, layout } = figures;
const rows = cellShare.length / cols;
const [cw, cl] = [W / cols, L / rows];
const start = scaleStart(cellShare.filter((v) => v >= 0).map((v) => v / 100));

interface RoofPlanProps {
  /** `now`: sun or shadow at the page's time. `year`: each spot's share of the best spot over a year. */
  show: 'now' | 'year';
  panels?: boolean;
  label: string;
}

/** The sample roof from above, north up, drawn from the planner's own results. */
export function RoofPlan({ show, panels = false, label }: RoofPlanProps) {
  const lit = useSunClock((s) => (show === 'now' ? s.moment.lit : null));
  const [spot, setSpot] = useState<number | null>(null);
  const t = useSiteCopy().plan;
  const share = spot === null ? null : cellShare[spot];
  const readout = show === 'now' ? null : share === null ? t.hint : share < 0 ? t.blocked : t.spot.replace('{share}', String(share));

  const pick = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const c = Math.floor(((event.clientX - box.left) / box.width) * cols);
    const r = Math.floor(((event.clientY - box.top) / box.height) * rows);
    setSpot(c >= 0 && c < cols && r >= 0 && r < rows ? r * cols + c : null);
  };

  return (
    <figure className="roofplan">
      <svg viewBox={`0 0 ${W} ${L}`} role="img" aria-label={label} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setSpot(null)}>
        {cellShare.map((value, i) => {
          const fill = value < 0 ? ROOF_COLORS.blocked : lit ? (lit[i] ? '#fbc044' : '#41554d') : shareColour(value / 100, start);
          return <rect key={i} x={(i % cols) * cw} y={Math.floor(i / cols) * cl} width={cw - 0.05} height={cl - 0.05} fill={fill} className="roofplan-cell" />;
        })}
        {roofObstacles.map((o) => (
          <rect key={o.id} x={W / 2 + o.relX - o.width / 2} y={L / 2 + o.relZ - o.length / 2} width={o.width} height={o.length} fill="#e7ece9" />
        ))}
        <g className={`roofplan-panels ${panels ? 'is-on' : ''}`}>
          {layout.map(([x, z, w, l], i) => (
            <g key={i} style={{ transitionDelay: `${i * 18}ms` }}>
              <rect x={W / 2 + x - w / 2} y={L / 2 + z - l / 2} width={w} height={l} fill="#0f2430" stroke="#f7fbf9" strokeWidth=".07" />
              <path d={w > l ? `M${W / 2 + x} ${L / 2 + z - l / 2}v${l}` : `M${W / 2 + x - w / 2} ${L / 2 + z}h${w}`} stroke="#7f97a0" strokeWidth=".04" />
            </g>
          ))}
        </g>
        {spot !== null && show === 'year' && <rect x={(spot % cols) * cw} y={Math.floor(spot / cols) * cl} width={cw} height={cl} fill="none" stroke="#fff" strokeWidth=".16" />}
        <rect x={getParapetThickness(SAMPLE) / 2} y={getParapetThickness(SAMPLE) / 2} width={W - getParapetThickness(SAMPLE)} height={L - getParapetThickness(SAMPLE)} fill="none" stroke="#f7fbf9" strokeWidth={getParapetThickness(SAMPLE)} />
      </svg>
      {readout && <figcaption>{readout}</figcaption>}
    </figure>
  );
}
