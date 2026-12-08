import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1a0b3b"/>
      <stop offset="50%" stop-color="#35156b"/>
      <stop offset="100%" stop-color="#090518"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ff4fa3"/>
      <stop offset="50%" stop-color="#ffb84d"/>
      <stop offset="100%" stop-color="#55d8ff"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="220" cy="140" r="220" fill="#ff4fa3" opacity="0.18"/>
  <circle cx="980" cy="490" r="260" fill="#7c5cff" opacity="0.22"/>
  <rect x="90" y="95" width="1020" height="440" rx="36" fill="#ffffff" fill-opacity="0.07" stroke="#ffffff" stroke-opacity="0.2"/>
  <text x="600" y="245" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="5" fill="#cec4ef">INTERACTIVE 3D BIRTHDAY CARD</text>
  <text x="600" y="345" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="76" font-weight="800" fill="url(#accent)">Happy Birthday!</text>
  <text x="600" y="425" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="30" fill="#e6ddff">An interactive 3D story, glowing candles, and keepsake letter</text>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile(path.resolve('public', 'og-image.png'));
console.log('Generated public/og-image.png (1200x630)');
