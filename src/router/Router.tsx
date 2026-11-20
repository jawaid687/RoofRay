import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface RouterContextType {
  currentPath: string;
  navigate: (to: string) => void;
}

const RouterContext = createContext<RouterContextType>({
  currentPath: '/',
  navigate: () => {},
});

export function useRouter() {
  return useContext(RouterContext);
}

function getInitialPath(): string {
  if (typeof window === 'undefined') return '/';
  const pathname = window.location.pathname;
  if (pathname.startsWith('/app')) return '/app';
  if (pathname.startsWith('/docs')) return '/docs';
  return '/';
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [currentPath, setCurrentPath] = useState<string>(getInitialPath);

  useEffect(() => {
    const handlePopState = () => {
      const path = getInitialPath();
      setCurrentPath(path);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Synchronize document.body class with route for proper scrolling behavior
  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (currentPath.startsWith('/app')) {
        document.body.classList.add('app-mode');
      } else {
        document.body.classList.remove('app-mode');
      }
    }
  }, [currentPath]);

  const navigate = (to: string) => {
    const url = new URL(to, window.location.origin);
    let targetPath = '/';
    if (url.pathname.startsWith('/app')) {
      targetPath = '/app';
    } else if (url.pathname.startsWith('/docs')) {
      targetPath = '/docs';
    }

    window.history.pushState({}, '', to);
    setCurrentPath(targetPath);
    if (url.hash) {
      const element = document.getElementById(url.hash.slice(1));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <RouterContext.Provider value={{ currentPath, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function Route({ path, component: Component }: { path: string; component: React.ComponentType }) {
  const { currentPath } = useRouter();
  if (
    path === currentPath ||
    (path === '/app' && currentPath.startsWith('/app')) ||
    (path === '/docs' && currentPath.startsWith('/docs'))
  ) {
    return <Component />;
  }
  return null;
}
