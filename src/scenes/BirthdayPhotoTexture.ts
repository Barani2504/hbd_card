import { useEffect, useState } from 'react';
import * as THREE from 'three';

/**
 * Generates a warm festive portrait texture of celebrating friends ("Birthday People")
 * used inside the 3D room photo frame whenever a custom photoUrl is not provided.
 */
function createDefaultBirthdayPortraitTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Warm sunset gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 512, 640);
  bg.addColorStop(0, '#ffe4f2');
  bg.addColorStop(0.55, '#f6e7ff');
  bg.addColorStop(1, '#fff3d6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 640);

  // Soft bokeh circles
  const bokeh = [
    { x: 90, y: 110, r: 42, c: 'rgba(255, 79, 163, 0.18)' },
    { x: 420, y: 130, r: 54, c: 'rgba(124, 92, 255, 0.16)' },
    { x: 256, y: 80, r: 34, c: 'rgba(255, 211, 110, 0.25)' },
    { x: 430, y: 490, r: 48, c: 'rgba(85, 216, 255, 0.2)' },
  ];
  for (const b of bokeh) {
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Confetti ribbons & dots
  const colors = ['#ff4fa3', '#7c5cff', '#ffd36e', '#55d8ff', '#58c98a'];
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = colors[i % colors.length];
    const cx = 34 + ((i * 137) % 444);
    const cy = 28 + ((i * 89) % 420);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * 0.7) % Math.PI);
    ctx.fillRect(-6, -2.5, 12, 5);
    ctx.restore();
  }

  // Three happy celebrating friends (center birthday person + 2 friends beside them)
  const drawPerson = (
    cx: number,
    headY: number,
    scale: number,
    shirt: string,
    hair: string,
    skin: string,
    hatColor: string,
    isCenter = false
  ) => {
    ctx.save();
    ctx.translate(cx, headY);
    ctx.scale(scale, scale);

    // Shoulders / torso
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.ellipse(0, 128, 66, 78, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(66, 210);
    ctx.lineTo(-66, 210);
    ctx.closePath();
    ctx.fill();

    // Raised celebratory arms for outer friends or heart badge on center
    if (isCenter) {
      ctx.fillStyle = '#ffd36e';
      ctx.beginPath();
      ctx.arc(0, 120, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Neck + head
    ctx.fillStyle = skin;
    ctx.fillRect(-13, 38, 26, 28);
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();

    // Hair cap
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -10, 48, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();

    // Eyes & cheerful smile
    ctx.fillStyle = '#2d1c45';
    ctx.beginPath();
    ctx.arc(-15, -2, 4.5, 0, Math.PI * 2);
    ctx.arc(15, -2, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 110, 150, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-24, 9, 8, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(24, 9, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#2d1c45';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 8, 16, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();

    // Party hat (or golden crown on birthday star!)
    if (isCenter) {
      ctx.fillStyle = '#ffd36e';
      ctx.beginPath();
      ctx.moveTo(-26, -38);
      ctx.lineTo(-22, -72);
      ctx.lineTo(-8, -52);
      ctx.lineTo(0, -80);
      ctx.lineTo(8, -52);
      ctx.lineTo(22, -72);
      ctx.lineTo(26, -38);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.moveTo(-22, -40);
      ctx.lineTo(0, -95);
      ctx.lineTo(22, -40);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -96, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  drawPerson(138, 332, 0.92, '#7c5cff', '#3d2856', '#f7cbb2', '#55d8ff', false);
  drawPerson(374, 332, 0.92, '#55b8ff', '#59342a', '#e8b496', '#ff4fa3', false);
  drawPerson(256, 305, 1.06, '#ff4fa3', '#2a1d3d', '#ffd7c2', '#ffd36e', true);

  // Caption banner at bottom of photo
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fillRect(36, 526, 440, 76);
  ctx.strokeStyle = '#e8c47a';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 526, 440, 76);

  ctx.fillStyle = '#2d1c45';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Happy Birthday Memories!', 256, 565);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function useBirthdayPhotoTexture(photoUrl: string): THREE.Texture {
  const [customTex, setCustomTex] = useState<THREE.Texture | null>(null);
  const [fallbackTex] = useState<THREE.Texture>(() => createDefaultBirthdayPortraitTexture());

  useEffect(() => {
    const trimmed = photoUrl.trim();
    if (!trimmed) {
      setCustomTex(null);
      return;
    }

    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      trimmed,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        setCustomTex(loaded);
      },
      undefined,
      () => {
        if (!cancelled) setCustomTex(null);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [photoUrl]);

  useEffect(() => {
    return () => {
      customTex?.dispose();
    };
  }, [customTex]);

  useEffect(() => {
    return () => {
      fallbackTex.dispose();
    };
  }, [fallbackTex]);

  return customTex ?? fallbackTex;
}
