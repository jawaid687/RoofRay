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

type Vec3 = [number, number, number];
interface Placement {
  position?: Vec3;
  scale?: Vec3;
}

function Model({ url, position, scale }: Placement & { url: string }) {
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
  // The group carries the placement, so the fallback beside it is never moved or stretched.
  return (
    <group position={position} scale={scale}>
      <primitive object={copy} />
    </group>
  );
}

class Fallback extends Component<{ url: string; fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('3D model did not load, using the fallback shape.', error);
    useGLTF.clear(this.props.url); // so the next time it is shown, it is fetched again
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface AssetModelProps extends Placement {
  id: AssetId;
  fallback: ReactNode;
  /** Only for testing the fallback. */
  url?: string;
}

export function AssetModel({ id, fallback, url = ASSETS[id].url, position, scale }: AssetModelProps) {
  return (
    <Fallback key={url} url={url} fallback={fallback}>
      <Suspense fallback={fallback}>
        <Model url={url} position={position} scale={scale} />
      </Suspense>
    </Fallback>
  );
}
