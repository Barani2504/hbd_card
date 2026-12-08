import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('public', 'audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SAMPLE_RATE = 11025; // compact 11.025 kHz 16-bit mono PCM (~22 KB/s)

function writeWav(filename, samples) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM
  buf.writeUInt16LE(1, 20); // Linear PCM
  buf.writeUInt16LE(1, 22); // Mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  const outPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(outPath, buf);
  return fs.statSync(outPath).size;
}

function gen(durationSec, fn) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const arr = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    arr[i] = fn(i / SAMPLE_RATE, i);
  }
  return arr;
}

let total = 0;

// 1. Switch click (0.14s)
total += writeWav(
  'switch.wav',
  gen(0.14, (t) => {
    const env = Math.exp(-t * 36);
    return env * (0.45 * Math.sin(2 * Math.PI * 880 * t) + 0.35 * Math.sin(2 * Math.PI * 1420 * t));
  })
);

// 2. Door creak (0.45s)
total += writeWav(
  'door.wav',
  gen(0.45, (t) => {
    const env = Math.sin((t / 0.45) * Math.PI) * 0.45;
    const freq = 140 - t * 90 + Math.sin(t * 28) * 12;
    return env * (Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(4 * Math.PI * freq * t));
  })
);

// 3. Spooky shimmer (0.8s)
total += writeWav(
  'spooky.wav',
  gen(0.8, (t) => {
    const env = Math.sin((t / 0.8) * Math.PI) * Math.exp(-t * 1.4);
    const vibrato = Math.sin(t * 18) * 6;
    return (
      env *
      0.4 *
      (Math.sin(2 * Math.PI * (311.13 + vibrato) * t) +
        0.7 * Math.sin(2 * Math.PI * (233.08 - vibrato) * t))
    );
  })
);

// 4. Gift unwrap sparkle arpeggio (0.55s)
total += writeWav(
  'gift.wav',
  gen(0.55, (t) => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    let sum = 0;
    notes.forEach((f, idx) => {
      const dt = t - idx * 0.08;
      if (dt > 0) sum += Math.exp(-dt * 9) * Math.sin(2 * Math.PI * f * dt) * 0.28;
    });
    return sum;
  })
);

// 5. Candle blow-out soft wind whoosh (0.45s)
let lpf = 0;
total += writeWav(
  'blow.wav',
  gen(0.45, (t) => {
    const env = Math.sin((t / 0.45) * Math.PI) * Math.exp(-t * 2.5);
    const white = Math.random() * 2 - 1;
    lpf = lpf * 0.82 + white * 0.18;
    return env * lpf * 1.4;
  })
);

// 6. Warm seamless music-box ambient loop (4.0s chord cycle)
total += writeWav(
  'ambient.wav',
  gen(4.0, (t) => {
    const chords = [
      [261.63, 329.63, 392.0],
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 493.88],
      [246.94, 349.23, 392.0],
    ];
    const slot = Math.min(3, Math.floor(t));
    const localT = t - slot;
    const env = Math.sin(Math.min(1, localT / 0.08) * (Math.PI / 2)) * Math.exp(-localT * 1.8);
    let sum = 0;
    for (const f of chords[slot]) {
      sum += Math.sin(2 * Math.PI * f * localT) * 0.16;
    }
    return env * sum;
  })
);

console.log(`Generated public/audio/*.wav total: ${(total / 1024).toFixed(1)} KB`);
