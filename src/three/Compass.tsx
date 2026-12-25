import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useSolarStore } from '../store/useSolarStore';
import { useLanguage } from '../i18n/useLanguage';

// Just outside the ring road, clear of every building
const PERIMETER_RADIUS = 58;
const LETTER_FONT = '600 72px "Public Sans", "Hind Siliguri", "Noto Sans Bengali", sans-serif';

/** One map-style letter: white with a soft dark edge, so it reads on grass by day and by night. */
function createLetterTexture(letter: string, north: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(20, 28, 24, 0.6)';
    ctx.fillStyle = '#ffffff';
    ctx.font = LETTER_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(letter, 64, 104);
    ctx.fillText(letter, 64, 104);
    if (north) {
      // The usual north mark: a red pointer over the letter
      ctx.beginPath();
      ctx.moveTo(64, 12);
      ctx.lineTo(82, 44);
      ctx.lineTo(46, 44);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#e5483f';
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** N, E, S and W around the site (north is -Z, east is +X), turned with the site's true north. */
export function Compass() {
  const showCompass = useSolarStore((s) => s.showCompass);
  const northOffsetDeg = useSolarStore((s) => s.location.northOffsetDeg || 0);
  const letters = useLanguage((s) => s.t.viewportControls.compassPoints);

  // A canvas does not wait for web fonts, so the letters are drawn again once theirs has arrived
  const [fontReady, setFontReady] = useState(0);
  useEffect(() => {
    let current = true;
    document.fonts?.load(LETTER_FONT, letters.join('')).then(
      () => current && setFontReady((n) => n + 1),
      () => undefined // offline: the fallback font stays
    );
    return () => {
      current = false;
    };
  }, [letters]);

  const textures = useMemo(() => letters.map((letter, i) => createLetterTexture(letter, i === 0)), [letters, fontReady]);
  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures]);

  if (!showCompass) return null;

  return (
    <group rotation={[0, (-northOffsetDeg * Math.PI) / 180, 0]}>
      {textures.map((texture, i) => {
        const azimuth = (i * Math.PI) / 2;
        return (
          <sprite
            key={i}
            position={[Math.sin(azimuth) * PERIMETER_RADIUS, 2.4, -Math.cos(azimuth) * PERIMETER_RADIUS]}
            scale={[3.6, 4.5, 1]}
          >
            <spriteMaterial map={texture} transparent toneMapped={false} />
          </sprite>
        );
      })}
    </group>
  );
}
