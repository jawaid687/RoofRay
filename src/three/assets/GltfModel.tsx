/**
 * Everything that needs the GLB loader. Loaded on demand (see AssetModel), so the loader is not part
 * of the first download.
 */
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { Tree } from '../streetLayout';

type Vec3 = [number, number, number];

/** One material per Blender material name, shared by every model. */
const sharedMaterials = new Map<string, THREE.Material>();

const shared = (material: THREE.Material) => {
  if (!sharedMaterials.has(material.name)) sharedMaterials.set(material.name, material);
  return sharedMaterials.get(material.name)!;
};

/** No Draco or Meshopt: the files are uncompressed and nothing is fetched from a CDN. */
const useModel = (url: string) => useGLTF(url, false, false).scene;

/** So a model that failed is fetched again the next time it is shown. */
export const forgetModel = (url: string) => useGLTF.clear(url);

export function GltfModel({ url, position, scale }: { url: string; position?: Vec3; scale?: Vec3 }) {
  const scene = useModel(url);
  const copy = useMemo(() => {
    const clone = scene.clone(true); // geometry stays shared with the cached original
    clone.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.material = shared(o.material as THREE.Material);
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

function Instances({ mesh, trees }: { mesh: THREE.Mesh; trees: Tree[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const instances = ref.current!;
    const item = new THREE.Object3D();
    trees.forEach((t, i) => {
      item.position.set(t.x, 0, t.z);
      item.rotation.set(0, t.turn, 0);
      item.scale.setScalar(t.scale);
      item.updateMatrix();
      instances.setMatrixAt(i, item.matrix);
    });
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere(); // otherwise it is culled as if it stood at the origin
  }, [trees]);
  // Geometry and material belong to the loader cache; only the instance buffer is freed on unmount.
  return <instancedMesh key={trees.length} ref={ref} args={[mesh.geometry, shared(mesh.material as THREE.Material), trees.length]} castShadow receiveShadow />;
}

/** Every copy of one tree shape, one draw call per material. */
export function GltfTrees({ url, trees }: { url: string; trees: Tree[] }) {
  const scene = useModel(url);
  const meshes = useMemo(() => {
    const found: THREE.Mesh[] = [];
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) found.push(o);
    });
    return found;
  }, [scene]);
  return (
    <>
      {meshes.map((mesh) => (
        <Instances key={mesh.uuid} mesh={mesh} trees={trees} />
      ))}
    </>
  );
}
