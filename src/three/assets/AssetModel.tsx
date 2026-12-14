/**
 * Blender models with a fallback: while one loads, or if it fails (a missing file comes back as the
 * app's HTML page), the simple shape is drawn instead. The loader itself is a separate download.
 */
import { Component, lazy, Suspense, type ReactNode } from 'react';
import type { Tree } from '../streetLayout';
import { ASSETS, type AssetId } from './manifest';

// If this download fails, the fallback shapes stay until the page is reloaded.
const loader = () => import('./GltfModel');
const GltfModel = lazy(() => loader().then((m) => ({ default: m.GltfModel })));
const GltfTrees = lazy(() => loader().then((m) => ({ default: m.GltfTrees })));

class Fallback extends Component<{ url: string; fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('3D model did not load, using the fallback shape.', error);
    // If the loader itself did not download there is nothing to clear.
    loader().then((m) => m.forgetModel(this.props.url), () => {});
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Guarded({ url, fallback, children }: { url: string; fallback: ReactNode; children: ReactNode }) {
  return (
    <Fallback key={url} url={url} fallback={fallback}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </Fallback>
  );
}

interface AssetModelProps {
  id: AssetId;
  fallback: ReactNode;
  /** Only for testing the fallback. */
  url?: string;
  position?: [number, number, number];
  scale?: [number, number, number];
}

export function AssetModel({ id, fallback, url = ASSETS[id].url, position, scale }: AssetModelProps) {
  return (
    <Guarded url={url} fallback={fallback}>
      <GltfModel url={url} position={position} scale={scale} />
    </Guarded>
  );
}

export function TreeModels({ id, trees, fallback }: { id: AssetId; trees: Tree[]; fallback: ReactNode }) {
  const { url } = ASSETS[id];
  return (
    <Guarded url={url} fallback={fallback}>
      <GltfTrees url={url} trees={trees} />
    </Guarded>
  );
}
