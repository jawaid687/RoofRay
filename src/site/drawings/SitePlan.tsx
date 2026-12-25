import { INITIAL_BUILDINGS } from '../../data/buildings';
import { useLanguage } from '../../i18n/useLanguage';
import { getParapetHeight } from '../../simulation/parapets';
import { shadowOnRoof, shadowOutline, type Point } from '../geometry';
import { SAMPLE, SAMPLE_GRID, useSunClock } from '../sunClock';

const BOXES = INITIAL_BUILDINGS.map((b) => ({ x: b.position[0], z: b.position[2], width: b.width, length: b.length, height: b.height + getParapetHeight(b) }));
const { cols, rows, cells } = SAMPLE_GRID;
const [cw, cl] = [SAMPLE.width / cols, SAMPLE.length / rows];
const points = (outline: Point[]) => outline.map((p) => p.join()).join(' ');

/**
 * The eight sample buildings from above, north up, with the shadows they throw at the page's time on
 * the ground and on each other. The sample roof shows the planner's own check of each spot.
 */
export function SitePlan({ label }: { label: string }) {
  const { sun, lit } = useSunClock((s) => s.moment);
  const unit = useLanguage((s) => (s.language === 'bn' ? 'মি' : 'm'));
  return (
    <svg className="siteplan" viewBox="-52 -46 104 96" role="img" aria-label={label}>
      {BOXES.map((box, i) => <polygon key={i} points={points(shadowOutline(box, sun))} className="siteplan-shadow" />)}
      {INITIAL_BUILDINGS.map((b, i) => {
        const [left, top] = [b.position[0] - b.width / 2, b.position[2] - b.length / 2];
        const sample = b.id === SAMPLE.id;
        return (
          // A nested drawing cuts everything on a roof at the roof's edge.
          <g key={b.id}>
            <svg x={left} y={top} width={b.width} height={b.length} viewBox={`${left} ${top} ${b.width} ${b.length}`}>
              <rect x={left} y={top} width={b.width} height={b.length} className={sample ? 'siteplan-sunlit' : 'siteplan-roof'} />
              {sample
                ? cells.map((cell, c) => !lit[c] && <rect key={c} x={left + cell.gridX * cw} y={top + cell.gridZ * cl} width={cw + 0.03} height={cl + 0.03} className="siteplan-unlit" />)
                : BOXES.map((box, j) => j !== i && <polygon key={j} points={points(shadowOnRoof(box, b.height, sun))} className="siteplan-shadow" />)}
            </svg>
            <rect x={left} y={top} width={b.width} height={b.length} className={sample ? 'siteplan-edge siteplan-sample' : 'siteplan-edge'} />
            <text x={b.position[0]} y={b.position[2] + 1.2}>{b.height} {unit}</text>
          </g>
        );
      })}
    </svg>
  );
}
