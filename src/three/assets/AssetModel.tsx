/**
 * Loads one Blender model. While it loads, or if it fails (a missing file comes back as the app's
 * HTML page), the fallback is drawn instead.
 */
import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { ASSETS, type AssetId } from './manifest';

/** One material per Blender material name, shared by every model. */
const sharedMaterials = new Map<string, THREE.Material>();

function Model({ url }: { url: string }) {
  // No Draco or Meshopt: the files are uncompressed and nothing is fetched from a CDN.
  const { scene } = useGLTF(url, false, false);
  const copy = useMemo(() => {
    const clone = scene.clone(true); // geometry stays shared with the cached original
    clone.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const material = o.material as THREE.Material;
      if (!sharedMaterials.has(material.name)) sharedMaterials.set(material.name, material);
      o.material = sharedMaterials.get(material.name)!;
      o.castShadow = o.receiveShadow = true;
    });
    return clone;
  }, [scene]);
  return <primitive object={copy} />;
}

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('3D model did not load, using the fallback shape.', error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface AssetModelProps {
  id: AssetId;
  fallback: ReactNode;
  /** Only for testing the fallback. */
  url?: string;
}

export function AssetModel({ id, fallback, url = ASSETS[id].url }: AssetModelProps) {
  return (
    <Fallback key={url} fallback={fallback}>
      <Suspense fallback={fallback}>
        <Model url={url} />
      </Suspense>
    </Fallback>
  );
}
