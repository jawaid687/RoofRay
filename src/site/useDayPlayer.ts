import { useEffect, useRef } from 'react';
import { momentAt, nextMinute, OPENING, useSunClock } from './sunClock';

const START = 8 * 60;

/**
 * Plays the day from the moment the page opens, for as long as the section it is given stays in view.
 * It runs whatever the motion setting: only light and shade change, the camera does not, and the
 * day's band has a pause button.
 */
export function useDayPlayer() {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const clock = useSunClock;
    if (clock.getState().playing) clock.setState({ moment: momentAt(START, 'december') });
    let inView = true;
    let frame = 0;
    let last = 0;
    // Between whole minutes, which are all the page redraws
    let exact = { minutes: START, season: clock.getState().moment.season };
    const step = (now: number) => {
      const elapsed = Math.min(100, now - (last || now));
      last = now;
      const { playing, moment } = clock.getState();
      if (playing && inView) {
        // Someone else moved the sun since: carry on from there
        if (Math.floor(exact.minutes) !== moment.minutes || exact.season !== moment.season) exact = { minutes: moment.minutes, season: moment.season };
        exact = nextMinute(exact.minutes, exact.season, elapsed);
        if (Math.floor(exact.minutes) !== moment.minutes || exact.season !== moment.season) clock.setState({ moment: momentAt(Math.floor(exact.minutes), exact.season) });
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    // Lets go before the next section takes the sun to noon
    const seen = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }, { rootMargin: '-60% 0px 0px 0px' });
    seen.observe(section.current!);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      // Other pages open in good light, not wherever the day happened to stop
      if (clock.getState().playing) clock.setState({ moment: momentAt(...OPENING) });
    };
  }, []);
  return section;
}
