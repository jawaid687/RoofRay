import type { Season } from '../sunClock';

export type StillName = 'tank' | 'panels' | 'street' | 'above';

/** When each picture was taken. scripts/site-stills.html renders them at these times. */
export const STILL_TIMES: Record<StillName, [minutes: number, season: Season]> = {
  tank: [940, 'december'],
  panels: [900, 'june'],
  street: [930, 'december'],
  above: [930, 'december'],
};

/** A picture of the sample neighbourhood, rendered from RoofModel. */
export const Still = ({ name }: { name: StillName }) => <img src={`/site/${name}.webp`} alt="" width={1000} height={1000} loading="lazy" decoding="async" />;
