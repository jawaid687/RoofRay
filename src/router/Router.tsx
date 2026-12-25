import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { matchRoute } from './routes';

interface RouterContextType {
  currentPath: string;
  navigate: (to: string) => void;
}

const RouterContext = createContext<RouterContextType>({ currentPath: '/', navigate: () => {} });

export function useRouter() {
  return useContext(RouterContext);
}

/** Where to look once the new page is on screen: a heading, or a scroll position. */
type Landing = { hash: string } | { y: number };

function land(target: Landing) {
  if ('hash' in target) document.getElementById(decodeURIComponent(target.hash))?.scrollIntoView();
  else window.scrollTo(0, target.y);
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);
  const landing = useRef<Landing | null>(null);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      landing.current = { y: event.state?.y ?? 0 };
      setCurrentPath(window.location.pathname);
    };
    // Pages are drawn after the browser would restore the position, so the site does it itself.
    window.history.scrollRestoration = 'manual';
    const keepPosition = () => window.history.replaceState({ ...window.history.state, y: window.scrollY }, '');
    window.addEventListener('popstate', onPopState);
    window.addEventListener('pagehide', keepPosition);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pagehide', keepPosition);
    };
  }, []);

  // The planner fills the window and never scrolls; every other page does.
  useLayoutEffect(() => {
    document.body.classList.toggle('app-mode', matchRoute(currentPath).kind === 'app');
    if (landing.current) land(landing.current);
    landing.current = null;
  }, [currentPath]);

  const navigate = (to: string) => {
    const url = new URL(to, window.location.origin);
    const target: Landing = url.hash ? { hash: url.hash.slice(1) } : { y: 0 };
    window.history.replaceState({ ...window.history.state, y: window.scrollY }, '');
    window.history.pushState({}, '', to);
    if (url.pathname === currentPath) return land(target);
    landing.current = target;
    setCurrentPath(url.pathname);
  };

  return <RouterContext.Provider value={{ currentPath, navigate }}>{children}</RouterContext.Provider>;
}

/** A real link: opens in place on a plain click, and works with new tabs, copying and no script. */
export function Link({ to, onClick, ...rest }: { to: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const { navigate } = useRouter();
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={follow} {...rest} />;
}
