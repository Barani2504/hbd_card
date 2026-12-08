import type { StageId } from '../scenes/sceneTypes';

export interface ModelAssetEntry {
  id: string;
  url: string;
  title: string;
  author: string;
  sourceUrl: string;
  license: string;
  modified: string;
  critical?: boolean;
  preloadForStages?: StageId[];
}

export const MODEL_ASSETS: ModelAssetEntry[] = [
  {
    id: 'gift-box',
    url: '/models/gift-box.glb',
    title: 'Gift',
    author: 'gorzi',
    sourceUrl: 'https://sketchfab.com/3d-models/gift-f3d8abcd3b9442f39a9a2017d59b26a1',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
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
    preloadForStages: ['dark-room', 'empty-room'],
  },
  {
    id: 'wooden-door',
    url: '/models/wooden-door.glb',
    title: 'Simple Wooden Door',
    author: 'kusuma844',
    sourceUrl: 'https://sketchfab.com/3d-models/simple-wooden-door-19e6a54d3d14466a9099d58c71619d5a',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
    preloadForStages: ['dark-room', 'empty-room', 'hallway'],
  },
  {
    id: 'ghost',
    url: '/models/ghost.glb',
    title: 'Character Ghost',
    author: 'Elbolillo',
    sourceUrl: 'https://sketchfab.com/3d-models/character-ghost-1d008085494f47fb81e408b506025d0d',
    license: 'CC-BY-4.0',
    modified: 'compressed/simplified',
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
    preloadForStages: ['gift', 'celebration', 'letter', 'finale'],
  },
  {
    id: 'balloons',
    url: '/models/balloons.glb',
    title: 'Colorful Balloons',
    author: 'assetfactory',
    sourceUrl: 'https://sketchfab.com/3d-models/colorful-balloons-27200b6b364f45c085c5e99b891fa5c6',
    license: 'Sketchfab Standard',
    modified: 'compressed/simplified',
    critical: true,
    preloadForStages: ['hero', 'gift', 'celebration'],
  },
  {
    id: 'balloon-arch',
    url: '/models/balloon-arch.glb',
    title: 'Balloon Arch',
    author: 'NightmareBunny_Officiel',
    sourceUrl: 'https://sketchfab.com/3d-models/balloon-arch-95c3d09a6515445db1b0280ce71372c8',
    license: 'Sketchfab Standard',
    modified: 'compressed/simplified',
    preloadForStages: ['gift', 'celebration'],
  },
];

export const CRITICAL_MODEL_URLS = MODEL_ASSETS.filter((m) => m.critical).map((m) => m.url);
