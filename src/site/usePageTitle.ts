import { useEffect } from 'react';
import { withFigures } from './content/figureText';

/** The browser tab's title and the description search engines show. */
export function usePageTitle(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', withFigures(description));
  }, [title, description]);
}
