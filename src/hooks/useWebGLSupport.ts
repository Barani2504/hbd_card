import { useEffect, useState } from 'react';

export type QualityTier = 'high' | 'medium' | 'low';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );

  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  return visible;
}

export function useWebGLSupport(): { supported: boolean; quality: QualityTier } {
  const [state] = useState<{ supported: boolean; quality: QualityTier }>(() => {
    if (typeof window === 'undefined') {
      return { supported: true, quality: 'high' };
    }
    const supported =
      'WebGL2RenderingContext' in window || 'WebGLRenderingContext' in window;

    const cores = navigator.hardwareConcurrency ?? 4;
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
    const isSmallScreen = window.innerWidth < 640;

    let quality: QualityTier = 'high';
    if (cores <= 2 || mem <= 2) quality = 'low';
    else if (cores <= 4 || mem <= 4 || isSmallScreen) quality = 'medium';

    return { supported, quality };
  });

  return state;
}

export function triggerHaptic(pattern: number | number[] = 18) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported browsers
    }
  }
}
