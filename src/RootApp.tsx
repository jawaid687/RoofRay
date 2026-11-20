import { RouterProvider, Route } from './router/Router';
import { LandingPage } from './pages/LandingPage';
import { App } from './App';
import { DocsPage } from './pages/DocsPage';

export function RootApp() {
  return (
    <RouterProvider>
      <Route path="/" component={LandingPage} />
      <Route path="/app" component={App} />
      <Route path="/docs" component={DocsPage} />
    </RouterProvider>
  );
}

export default RootApp;
