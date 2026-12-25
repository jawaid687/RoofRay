import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useSolarStore } from '../store/useSolarStore';
import { skyAt } from './skyEnvironment';

/** Where the drawn ground ends; the sky's horizon sits on this circle from any camera position. */
export const GROUND_RADIUS = 160;
const DOME_RADIUS = 400;
const STAR_COUNT = 4500;

/** Height of a view direction above the visible edge of the ground, in radians. */
const HORIZON_GLSL = /* glsl */ `
  float aboveHorizon(vec3 dir) {
    vec2 u = normalize(dir.xz + vec2(1e-5));
    vec2 p = cameraPosition.xz;
    float along = dot(p, u);
    float reach = -along + sqrt(max(0.0, along * along + ${GROUND_RADIUS.toFixed(1)} * ${GROUND_RADIUS.toFixed(1)} - dot(p, p)));
    float dip = atan(max(0.0, cameraPosition.y), max(20.0, reach));
    return asin(clamp(dir.y, -1.0, 1.0)) + dip;
  }
`;

const domeShader = {
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uZenith;
    uniform vec3 uHorizon;
    uniform vec3 uGlow;
    uniform float uGlowStrength;
    uniform vec3 uSun;
    varying vec3 vDir;
    ${HORIZON_GLSL}
    void main() {
      vec3 dir = normalize(vDir);
      float h = aboveHorizon(dir);
      vec3 sky = mix(uHorizon, uZenith, 1.0 - exp(-max(h, 0.0) * 3.2));
      // Scattering: a wide warm band low on the sun's side, and a tight bloom around the sun itself
      float facing = max(dot(normalize(dir.xz + vec2(1e-5)), normalize(uSun.xz + vec2(1e-5))), 0.0);
      float band = pow(facing, 3.0) * exp(-max(h, 0.0) * 5.0) * smoothstep(0.75, 0.1, uSun.y);
      float bloom = pow(max(dot(dir, normalize(uSun)), 0.0), 90.0);
      float glow = clamp(band * 0.75 + bloom * 0.8, 0.0, 1.0) * uGlowStrength;
      // Below the horizon the glow fades into plain haze, which is what the ground's edge fades to
      glow *= smoothstep(-0.12, 0.0, h);
      gl_FragColor = vec4(mix(sky, uGlow, glow), 1.0);
      #include <colorspace_fragment>
      // Fine dither: wide, slow gradients band visibly on 8-bit screens
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
    }
  `,
};

const starShader = {
  vertexShader: /* glsl */ `
    attribute float aSize;
    attribute vec3 aTint;
    uniform float uStars;
    uniform float uPixelRatio;
    varying vec4 vStar;
    ${HORIZON_GLSL}
    void main() {
      // Stars dim towards the horizon, where there is more air and haze in the way
      float clear = smoothstep(0.0, 0.14, aboveHorizon(normalize(position)));
      vStar = vec4(aTint, uStars * clear * min(1.0, aSize / 2.2));
      gl_PointSize = aSize * uPixelRatio;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec4 vStar;
    void main() {
      float edge = smoothstep(0.5, 0.15, length(gl_PointCoord - 0.5));
      gl_FragColor = vec4(vStar.rgb, vStar.a * edge);
    }
  `,
};

/** The same scatter of stars on every load: mostly faint, a few bright, some warm or blue. */
function createStars(): THREE.BufferGeometry {
  let seed = 41;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const positions: number[] = [];
  const sizes: number[] = [];
  const tints: number[] = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    // Reaches below eye level because the visible horizon does too, from a raised camera
    const y = -0.5 + random() * 1.5;
    const angle = random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    const d = DOME_RADIUS * 0.98;
    positions.push(Math.cos(angle) * r * d, y * d, Math.sin(angle) * r * d);
    sizes.push(1.4 + Math.pow(random(), 6) * 2.8);
    const hue = random();
    tints.push(...(hue < 0.15 ? [1, 0.86, 0.72] : hue < 0.4 ? [0.78, 0.86, 1] : [1, 1, 1]));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  geometry.setAttribute('aTint', new THREE.Float32BufferAttribute(tints, 3));
  return geometry;
}

/** Sky, sun glow and stars. It travels with the camera, so the sky never gets closer. */
export function SkyDome() {
  const sunState = useSolarStore((s) => s.sunState);
  const group = useRef<THREE.Group>(null);

  const [dome, stars, starGeometry] = useMemo(
    () => [
      new THREE.ShaderMaterial({
        ...domeShader,
        uniforms: {
          uZenith: { value: new THREE.Color() },
          uHorizon: { value: new THREE.Color() },
          uGlow: { value: new THREE.Color() },
          uGlowStrength: { value: 0 },
          uSun: { value: new THREE.Vector3(0, 1, 0) },
        },
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
      }),
      new THREE.ShaderMaterial({
        ...starShader,
        uniforms: { uStars: { value: 0 }, uPixelRatio: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
      createStars(),
    ],
    []
  );
  useEffect(
    () => () => {
      dome.dispose();
      stars.dispose();
      starGeometry.dispose();
    },
    [dome, stars, starGeometry]
  );

  const look = useMemo(() => skyAt(sunState.elevationDeg), [sunState.elevationDeg]);
  useEffect(() => {
    dome.uniforms.uZenith.value.set(look.zenith);
    dome.uniforms.uHorizon.value.set(look.horizon);
    dome.uniforms.uGlow.value.set(look.glow);
    dome.uniforms.uGlowStrength.value = look.glowStrength;
    stars.uniforms.uStars.value = look.stars;
  }, [look, dome, stars]);

  useFrame(({ camera, gl }) => {
    group.current?.position.copy(camera.position);
    // The glow surrounds the drawn sun disc, which hangs at a finite distance
    dome.uniforms.uSun.value.fromArray(sunState.lightPosition).sub(camera.position).normalize();
    stars.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return (
    <group ref={group}>
      <mesh material={dome} renderOrder={-10} frustumCulled={false} raycast={() => null}>
        <sphereGeometry args={[DOME_RADIUS, 48, 32]} />
      </mesh>
      <points geometry={starGeometry} material={stars} renderOrder={-9} frustumCulled={false} visible={look.stars > 0} raycast={() => null} />
    </group>
  );
}
