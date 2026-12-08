import { useEffect, useState } from 'react';

export type QualityTier = 'high' | 'medium' | 'low';

export function probeRealWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!gl) return false;
    const ext = (gl as WebGLRenderingContext).getExtension?.('WEBGL_lose_context');
    ext?.loseContext?.();
    return true;
  } catch {
    return false;
  }
}

export function useQuality(): { supported: boolean; quality: QualityTier } {
  const [supported, setSupported] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return 'WebGL2RenderingContext' in window || 'WebGLRenderingContext' in window;
  });

  const [quality] = useState<QualityTier>(() => {
    if (typeof window === 'undefined') return 'high';
    const cores = navigator.hardwareConcurrency ?? 4;
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
    const isSmallScreen = window.innerWidth < 640;
    if (cores <= 2 || mem <= 2) return 'low';
    if (cores <= 4 || mem <= 4 || isSmallScreen) return 'medium';
    return 'high';
  });

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!probeRealWebGLSupport()) {
        setSupported(false);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  return { supported, quality };
}
