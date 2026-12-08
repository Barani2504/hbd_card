import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';

const OUT_DIR = path.resolve('public', 'models');
const MAX_DIMS = {
  'wooden-door.glb': 256,
  'ghost.glb': 256,
  'gift-box.glb': 256,
  'air-balloons.glb': 256,
  'crown.glb': 256,
  'birthday-cake.glb': 256,
  'celebration-cake.glb': 256,
  'room-backdrop.glb': 256,
};

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
    'draco3d.encoder': await draco3d.createEncoderModule(),
  });

let total = 0;
for (const file of fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.glb'))) {
  const full = path.join(OUT_DIR, file);
  const maxDim = MAX_DIMS[file];
  if (maxDim) {
    const doc = await io.read(full);
    let changed = false;
    for (const tex of doc.getRoot().listTextures()) {
      const img = tex.getImage();
      if (!img) continue;
      const buf = Buffer.from(img);
      const meta = await sharp(buf).metadata();
      const pipeline = sharp(buf).resize(maxDim, maxDim, {
        fit: 'inside',
        withoutEnlargement: true,
      });
      const out = meta.hasAlpha
        ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
        : await pipeline.jpeg({ quality: 75, mozjpeg: true }).toBuffer();
      tex.setImage(new Uint8Array(out)).setMimeType(meta.hasAlpha ? 'image/png' : 'image/jpeg');
      changed = true;
    }
    if (changed) {
      await io.write(full, doc);
    }
  }
  const size = fs.statSync(full).size;
  total += size;
  console.log(`${file}: ${(size / 1024).toFixed(1)} KB`);
}
console.log(`Total: ${(total / (1024 * 1024)).toFixed(2)} MB`);
