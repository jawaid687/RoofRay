import { SAMPLE } from '../sunClock';
import figures from '../figures.json';
import { scaleStart, shareColour } from '../../utils/roofColors';

const { cols, cellShare, layout } = figures;
const rows = cellShare.length / cols;

/** Every open spot of the sample roof with its share of the best spot's sun, least first, and whether a panel lies over its middle. */
export const RANKED = cellShare
  .map((share, i) => {
    const x = ((i % cols) + 0.5) * (SAMPLE.width / cols) - SAMPLE.width / 2;
    const z = (Math.floor(i / cols) + 0.5) * (SAMPLE.length / rows) - SAMPLE.length / 2;
    return { share, panel: layout.some(([px, pz, w, l]) => Math.abs(px - x) <= w / 2 && Math.abs(pz - z) <= l / 2) };
  })
  .filter((c) => c.share >= 0)
  .sort((a, b) => a.share - b.share);
const start = scaleStart(RANKED.map((c) => c.share / 100));

/** The roof's spots side by side, least sun to most. With panels on, the spots they cover turn dark. */
export function SunRanking({ panels, label }: { panels: boolean; label: string }) {
  return (
    <svg className="ranking" viewBox={`0 0 ${RANKED.length} 100`} preserveAspectRatio="none" role="img" aria-label={label}>
      {RANKED.map(({ share, panel }, i) => (
        <rect key={i} x={i} y={100 - share} width={1.05} height={share} fill={panels && panel ? '#0f2430' : shareColour(share / 100, start)} style={{ transitionDelay: `${i * 2}ms` }} />
      ))}
    </svg>
  );
}
