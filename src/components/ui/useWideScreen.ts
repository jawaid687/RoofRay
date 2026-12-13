import { useEffect, useState } from 'react';

// The same breakpoint at which the workspace shows the 3D view beside the panel (Tailwind `lg`).
const WIDE_QUERY = '(min-width: 1024px)';

export function useWideScreen() {
  const [isWide, setIsWide] = useState(() => window.matchMedia(WIDE_QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY);
    const update = () => setIsWide(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return isWide;
}
