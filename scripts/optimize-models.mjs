import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  dedup,
  draco,
  flatten,
  join,
  prune,
  resample,
  simplify,
  weld,
} from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptSimplifier } from 'meshoptimizer';

const SRC_DIR = path.resolve('..', '3d models');
const OUT_DIR = path.resolve('public', 'models');
fs.mkdirSync(OUT_DIR, { recursive: true });

await MeshoptSimplifier.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
    'draco3d.encoder': await draco3d.createEncoderModule(),
  });

const JOBS = [
  {
    src: 'hps_light_bulb.glb',
    out: 'light-bulb.glb',
    ratio: 0.25,
    error: 0.01,
    texSize: 256,
  },
  {
    src: 'simple_wooden_door.glb',
    out: 'wooden-door.glb',
    ratio: 0.5,
    error: 0.005,
    texSize: 512,
  },
  {
    src: 'character_ghost.glb',
    out: 'ghost.glb',
    ratio: 0.7,
    error: 0.005,
    texSize: 256,
  },
  {
    src: 'gift.glb',
    out: 'gift-box.glb',
    ratio: 0.35,
    error: 0.008,
    texSize: 512,
  },
  {
    src: 'colorful_balloons.glb',
    out: 'balloons.glb',
    ratio: 0.45,
    error: 0.008,
    texSize: 256,
  },
  {
    src: 'air_baloons.glb',
    out: 'air-balloons.glb',
    ratio: 0.15,
    error: 0.02,
    texSize: 256,
  },
  {
    src: 'crown.glb',
    out: 'crown.glb',
    ratio: 0.3,
    error: 0.01,
    texSize: 256,
  },
  {
    src: 'timer_birthday_cake.glb',
    out: 'birthday-cake.glb',
    ratio: 0.08,
    error: 0.02,
    texSize: 256,
  },
  {
    src: path.join('main_birthday_cake', 'scene.gltf'),
    out: 'celebration-cake.glb',
    ratio: 0.02,
    error: 0.1,
    texSize: 256,
  },
  {
    src: 'childs_room_night_-_house_-_room.glb',
    out: 'room-backdrop.glb',
    ratio: 0.06,
    error: 0.03,
    texSize: 256,
  },
  {
    src: 'balloon_arch.glb',
    out: 'balloon-arch.glb',
    ratio: 0.15,
    error: 0.02,
    texSize: 256,
  },
];

let totalBytes = 0;

for (const job of JOBS) {
  const inputPath = path.join(SRC_DIR, job.src);
  const outputPath = path.join(OUT_DIR, job.out);

  if (!fs.existsSync(inputPath)) {
    console.warn(`SKIP missing: ${inputPath}`);
    continue;
  }

  console.log(`Processing ${job.src} -> ${job.out}...`);
  try {
    const doc = await io.read(inputPath);
    await doc.transform(
      dedup(),
      flatten(),
      join({ keepNamed: false }),
      weld({ tolerance: 0.001 }),
      simplify({
        simplifier: MeshoptSimplifier,
        ratio: job.ratio,
        error: job.error,
        lockBorder: false,
      }),
      resample(),
      prune(),
      draco({
        method: 'edgebreaker',
        encodeSpeed: 5,
        decodeSpeed: 5,
      })
    );
    await io.write(outputPath, doc);
    const bytes = fs.statSync(outputPath).size;
    totalBytes += bytes;
    console.log(`  OK: ${(bytes / 1024).toFixed(1)} KB`);
  } catch (err) {
    console.error(`  FAIL ${job.src}:`, err.message);
  }
}

console.log(`\nGeometry pass complete. Now run: node scripts/resize-textures.mjs`);
