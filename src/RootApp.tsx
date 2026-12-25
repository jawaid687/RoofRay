import { lazy, Suspense } from 'react';
import { RouterProvider, useRouter } from './router/Router';
import { matchRoute } from './router/routes';

// The planner and the public pages are downloaded apart: neither visitor waits for the other's code.
const Planner = lazy(() => import('./App').then((m) => ({ default: m.App })));
const SiteApp = lazy(() => import('./site/SiteApp'));

function Screen() {
  const { currentPath } = useRouter();
  return matchRoute(currentPath).kind === 'app' ? <Planner /> : <SiteApp />;
}

export function RootApp() {
  return (
    <RouterProvider>
      <Suspense fallback={null}><Screen /></Suspense>
    </RouterProvider>
  );
}

export default RootApp;
