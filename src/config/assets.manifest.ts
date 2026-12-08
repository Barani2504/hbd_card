import type { StageId } from '../scenes/sceneTypes';

export interface ModelAssetEntry {
  id: string;
  url: string;
  title: string;
  author: string;
  sourceUrl: string;
  license: string;
  modified?: string;
  kind: 'glb' | 'embed' | 'procedural';
  critical?: boolean;
  preloadForStages?: StageId[];
}

/**
 * Single source of truth for all 3D models, embeds, and audio credits.
 * Run `npm run sync:credits` after editing to regenerate `public/models/CREDITS.md`.
 */
export const ASSET_MANIFEST: ModelAssetEntry[] = [
  {
    id: 'celebration-cake',
    url: '/models/celebration-cake.glb',
    title: 'Hearts Unveiled: Valentine Cake Surprise',
    author: 'arloopa',
    sourceUrl: 'https://sketchfab.com/3d-models/hearts-unveiled-valentine-cake-surprise-0f6e937680cc447d91c14002b95b2c01',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
    kind: 'glb',
    critical: true,
    preloadForStages: ['hero', 'celebration', 'finale'],
  },
  {
    id: 'gift-box',
    url: '/models/gift-box.glb',
    title: 'Gift',
    author: 'gorzi',
    sourceUrl: 'https://sketchfab.com/3d-models/gift-f3d8abcd3b9442f39a9a2017d59b26a1',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
    kind: 'glb',
    critical: true,
    preloadForStages: ['hero', 'hallway', 'gift'],
  },
  {
    id: 'air-balloons',
    url: '/models/air-balloons.glb',
    title: 'Air Baloons',
    author: 'Uragan27',
    sourceUrl: 'https://sketchfab.com/3d-models/air-baloons-53da1c66ca944ed4a5fc1687f97fc7e7',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
    kind: 'glb',
    critical: true,
    preloadForStages: ['hero', 'celebration'],
  },
  {
    id: 'light-bulb',
    url: '/models/light-bulb.glb',
    title: 'HPS Light Bulb',
    author: 'siotech2011',
    sourceUrl: 'https://sketchfab.com/3d-models/hps-light-bulb-12f1f70b679640ce8ce8295100f5e3f0',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
    kind: 'glb',
    preloadForStages: ['hero', 'dark-room'],
  },
  {
    id: 'room-backdrop',
    url: '/models/room-backdrop.glb',
    title: "Child's room (night) - House - Room",
    author: 'JorandLehrer',
    sourceUrl: 'https://sketchfab.com/3d-models/childs-room-night-house-room-61cba61b285f40b9a2740155e5510c50',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
    kind: 'glb',
    critical: true,
    preloadForStages: ['dark-room', 'empty-room', 'hallway', 'celebration', 'finale'],
  },
  {
    id: 'wooden-door',
    url: '/models/wooden-door.glb',
    title: 'Simple Wood Door',
    author: 'AleixoAlonso',
    sourceUrl: 'https://sketchfab.com/3d-models/simple-wood-door-29cf049c163b4c52b84ed7d3ce967a6a',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
    kind: 'glb',
    preloadForStages: ['dark-room', 'empty-room'],
  },
  {
    id: 'ghost',
    url: '/models/ghost.glb',
    title: 'Character Ghost',
    author: 'Elbolillo',
    sourceUrl: 'https://sketchfab.com/3d-models/character-ghost-1d008085494f47fb81e408b506025d0d',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
    kind: 'glb',
    preloadForStages: ['empty-room', 'hallway'],
  },
  {
    id: 'crown',
    url: '/models/crown.glb',
    title: 'Simple Tiara',
    author: 'AnnikaVeksø',
    sourceUrl: 'https://sketchfab.com/3d-models/simple-tiara-d5a5bf3014c24780b619580aaf8b0793',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
    kind: 'glb',
    critical: true,
    preloadForStages: ['gift', 'celebration', 'letter', 'finale'],
  },
  {
    id: 'procedural-cake-arch',
    url: '',
    title: 'Procedural Multi-Tier Birthday Cake & Balloon Arch',
    author: 'Built-in Three.js Geometry',
    sourceUrl: 'https://github.com/mrdoob/three.js',
    license: 'CC0-1.0',
    kind: 'procedural',
  },
  {
    id: 'flower-crown-embed',
    url: 'https://sketchfab.com/models/190976d2ce5d4091b191c6cac4ea3f67/embed',
    title: 'Flower Crown (Online Interactive Embed)',
    author: 'bariacg',
    sourceUrl: 'https://sketchfab.com/3d-models/flower-crown-190976d2ce5d4091b191c6cac4ea3f67',
    license: 'Sketchfab Embed',
    kind: 'embed',
  },
];

export const GLB_ASSETS = ASSET_MANIFEST.filter((a) => a.kind === 'glb');
export const CRITICAL_MODEL_URLS = GLB_ASSETS.filter((m) => m.critical).map((m) => m.url);
