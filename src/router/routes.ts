/** Every address of the site, in one place. Unknown addresses are `missing`; they are not sent home. */
export const SITE_PATHS = ['/', '/how-it-works', '/installers', '/accuracy', '/about', '/privacy'] as const;
export type SitePath = (typeof SITE_PATHS)[number];

export type RouteMatch =
  | { kind: 'app' }
  | { kind: 'page'; path: SitePath }
  | { kind: 'docs'; slug: string | null }
  | { kind: 'missing' };

export function matchRoute(pathname: string): RouteMatch {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/app' || path.startsWith('/app/')) return { kind: 'app' };
  if (path === '/docs') return { kind: 'docs', slug: null };
  const doc = /^\/docs\/([a-z0-9-]+)$/.exec(path);
  if (doc) return { kind: 'docs', slug: doc[1] };
  const page = SITE_PATHS.find((p) => p === path);
  return page ? { kind: 'page', path: page } : { kind: 'missing' };
}
