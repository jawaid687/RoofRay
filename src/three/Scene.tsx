import { useRef, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { SunVisualizer } from './SunVisualizer';
import { Neighborhood } from './Neighborhood';
import { CameraController } from './CameraController';
import { SunPath } from './SunPath';
import { Compass } from './Compass';
import { SolarAnimator } from './SolarAnimator';
import { useSolarStore } from '../store/useSolarStore';
import { usePreferencesStore } from '../store/usePreferencesStore';
import { TouchGestureLayer } from './TouchGestureLayer';
import { SheetViewOffset } from './SheetViewOffset';
import { viewGesture } from './touchGesture';
import { clearPanelSelection } from './panelInspect';

export function Scene() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const sunElevation = useSolarStore((s) => s.sunState.elevationDeg);

  const light = usePreferencesStore((s) => s.theme) === 'light';

  const skyColor = useMemo(() => {
    if (light) {
      if (sunElevation < -6) return '#1b2440'; // Night stays dark
      if (sunElevation <= 0) return '#5d6494'; // Civil twilight
      if (sunElevation < 12) return '#f3cdb0'; // Peach dawn / dusk
      return '#e4ecea'; // Daylight sky, matched to the off-white shell
    }
    if (sunElevation < -6) return '#040711'; // Deep night
    if (sunElevation <= 0) return '#0d1222'; // Civil twilight indigo
    if (sunElevation < 12) return '#181422'; // Warm dusk / dawn horizon
    return '#2b3438'; // Daylight: soft slate, matched to the dark shell
  }, [sunElevation, light]);

  return (
    <div className="w-full h-full relative select-none">
      <Canvas
        shadows="soft"
        camera={{ position: [-54, 48, 62], fov: 42, near: 0.5, far: 600 }}
        gl={{ antialias: true, alpha: false }}
        className={`w-full h-full ${light ? 'bg-surface-2' : 'bg-bg'}`}
        // A finger tap on open sky or ground dismisses the inspected panel; mouse clicks are unchanged
        onPointerMissed={() => {
          if (viewGesture.isTouch() && viewGesture.wasTap()) clearPanelSelection();
        }}
        onCreated={({ scene, camera, gl }) => {
          (window as any).__three = { scene, camera, gl };
        }}
      >
        <color attach="background" args={[skyColor]} />
        <fog attach="fog" args={[skyColor, 140, 320]} />

        {/* Dynamic Sun Light, Realistic Shadows & Atmospheric Skylight */}
        <SunVisualizer />

        {/* 3D Sun Path Arc with Solstices & Equinox (FR-4.6) */}
        <SunPath />

        {/* 3D Architectural North Compass Rose (FR-4.6) */}
        <Compass />

        {/* 60 FPS Diurnal and Annual Animation Ticker (FR-2.4) */}
        <SolarAnimator />

        {/* 3D Neighborhood (Buildings, Roads, Trees, Roof Obstacles, Solar Panels) */}
        <Neighborhood />

        {/* Smooth Camera Interpolation when selecting buildings or demoing */}
        <CameraController controlsRef={controlsRef} />

        {/* Phone sheet: keeps the scene centre in the part of the view the sheet leaves visible */}
        <SheetViewOffset />

        {/* Tells a finger tap from an orbit or pinch */}
        <TouchGestureLayer />

        {/* Orbit Controls with bounded polar angles to avoid clipping beneath ground */}
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.7}
          zoomSpeed={0.9}
          panSpeed={0.8}
          screenSpacePanning={false} // pan slides along the ground instead of lifting the view
          minDistance={6} // close enough to inspect panels, rails and parapet copings
          maxDistance={160}
          maxPolarAngle={Math.PI / 2 - 0.05} // don't go below ground horizon
          target={[0, 8, 5]} // default site overview framing
        />
      </Canvas>
    </div>
  );
}
