import { useGLTF } from '@react-three/drei';
import { CRITICAL_MODEL_URLS, MODEL_ASSETS } from '../config/assets.manifest';
import type { StageId } from './sceneTypes';

useGLTF.setDecoderPath('/draco/');

export function preloadCriticalModels() {
  for (const url of CRITICAL_MODEL_URLS) {
    useGLTF.preload(url);
  }
}

export function preloadModelsForStage(stage: StageId) {
  const schedule =
    typeof window !== 'undefined' && 'requestIdleCallback' in window
      ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 1500 })
      : (cb: () => void) => window.setTimeout(cb, 250);

  schedule(() => {
    for (const asset of MODEL_ASSETS) {
      if (asset.preloadForStages?.includes(stage)) {
        useGLTF.preload(asset.url);
      }
    }
  });
}
