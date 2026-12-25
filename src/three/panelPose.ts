/** Where and how a panel sits on a roof in the 3D view: flush on a slope, on its low frame on a flat roof. */
import * as THREE from 'three';
import { getEquatorFacingAzimuthDeg, getPanelFacingZSign, getPanelSceneQuaternion, type Quat } from '../simulation/panelOrientation';
import { getRoofPlanes, installedTiltAt, roofHeightAt, roofPlaneAt } from '../simulation/roofShape';
import type { Building } from '../types';

export interface PanelPose {
  /** Roof surface above the building's base. */
  height: number;
  quaternion: Quat;
  /** Direction along z of the raised edge, for the legs; null when the panel lies flush. */
  raisedEdgeZ: 1 | -1 | null;
}

export function panelPose(building: Building, x: number, z: number, latitude: number, northOffsetDeg: number): PanelPose {
  const height = roofHeightAt(building, x, z);
  const slope = getRoofPlanes(building)[roofPlaneAt(building, x, z)];
  if (slope) return { height, quaternion: getPanelSceneQuaternion(slope.tiltDeg, slope.azimuthDeg), raisedEdgeZ: null };
  const tilt = installedTiltAt(building, x, z);
  const azimuth = getEquatorFacingAzimuthDeg(latitude);
  return {
    height,
    quaternion: getPanelSceneQuaternion(tilt, azimuth, northOffsetDeg),
    raisedEdgeZ: getPanelFacingZSign(tilt, azimuth, northOffsetDeg) === 1 ? -1 : 1,
  };
}

/** The slopes as one surface, for the pointer. */
export function slopeSurface(building: Building): THREE.BufferGeometry {
  const points = getRoofPlanes(building).flatMap(({ corners }) => corners.slice(1, -1).flatMap((_, i) => [corners[0], corners[i + 1], corners[i + 2]].flat()));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Edges of every slope, as line segments. */
export function slopeEdges(building: Building): THREE.BufferGeometry {
  const points = getRoofPlanes(building).flatMap(({ corners }) => corners.flatMap((c, i) => [...c, ...corners[(i + 1) % corners.length]]));
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
}
