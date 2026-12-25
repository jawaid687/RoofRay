import { createRoot } from 'react-dom/client';
import RoofModel, { type View } from '../src/site/drawings/RoofModel';
import { useSunClock, type Season } from '../src/site/sunClock';

const query = new URLSearchParams(window.location.search);
useSunClock.getState().setSeason((query.get('season') ?? 'december') as Season);
useSunClock.getState().setMinutes(Number(query.get('minutes') ?? 870));
createRoot(document.getElementById('root')!).render(<RoofModel still label="" view={(query.get('view') ?? 'roof') as View} />);
