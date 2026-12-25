import { useMemo } from 'react';
import { useSolarStore } from '../store/useSolarStore';
import { skyAt } from './skyEnvironment';

export function SunVisualizer() {
  const sunState = useSolarStore((s) => s.sunState);
  const showShadows = useSolarStore((s) => s.showShadows);

  const isDaylight = sunState.elevationDeg > 0;
  // Beam, fill and moonlight all blend with the sun's elevation (FR-4.3, FR-4.4)
  const look = useMemo(() => skyAt(sunState.elevationDeg), [sunState.elevationDeg]);

  // Soft sky quadrant bounce
  const skyFillPosition = useMemo<[number, number, number]>(() => {
    return [
      -sunState.vectorToSun[0] * 70,
      45,
      -sunState.vectorToSun[2] * 70,
    ];
  }, [sunState.vectorToSun]);

  return (
    <group>
      {/* Omni-directional Ambient Light (with smooth twilight/night handling) */}
      <ambientLight intensity={look.ambientIntensity} color="#e2e8f0" />

      {/* Primary Directional Sun Light driven directly by NOAA solar vector (FR-4.1, FR-4.2) */}
      {isDaylight && (
        <directionalLight
          position={sunState.lightPosition}
          intensity={look.sunIntensity}
          color={look.sunColor}
          castShadow={showShadows}
          // Covers the houses too, at the same shadow sharpness as before
          shadow-mapSize-width={3328}
          shadow-mapSize-height={3328}
          shadow-camera-near={10}
          shadow-camera-far={280}
          shadow-camera-left={-90}
          shadow-camera-right={90}
          shadow-camera-top={90}
          shadow-camera-bottom={-90}
          shadow-bias={-0.0003}
          shadow-normalBias={0.03}
          shadow-radius={3}
        />
      )}

      {/* Atmospheric Rayleigh Scattering Sky Fill (opposite quadrant, soft) */}
      {isDaylight && (
        <directionalLight
          position={skyFillPosition}
          intensity={0.4 * Math.min(1, sunState.elevationDeg / 10)}
          color="#93c5fd"
          castShadow={false}
        />
      )}

      {/* Moonlight: keeps roofs and panels readable at night. Casts no shadow, so it cannot be taken for shade data. */}
      {look.moonIntensity > 0 && (
        <directionalLight position={[-60, 90, 40]} intensity={look.moonIntensity} color="#a9bfe8" />
      )}

      {/* Sky-to-Ground Hemispherical Fill */}
      <hemisphereLight
        args={[look.hemiSky, look.hemiGround, look.hemiIntensity]}
      />

      {/* Visible Celestial Sun Sphere (FR-4.2); the glow around it belongs to the sky */}
      {sunState.elevationDeg > -4 && (
        <mesh position={sunState.lightPosition}>
          <sphereGeometry args={[3.4, 32, 32]} />
          <meshBasicMaterial
            color={look.sunColor}
            transparent
            opacity={Math.min(1, (sunState.elevationDeg + 4) / 4)}
            fog={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
