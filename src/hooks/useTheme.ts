import { useCallback, useEffect, useState } from 'react';
import type { ThemeMode } from '../config/card.config';

const STORAGE_KEY = 'hbd-theme';

export function useTheme(initialMode: ThemeMode = 'auto') {
  const [preference, setPreference] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'auto') return saved;
    } catch {
      // ignore storage errors
    }
    return initialMode;
  });

  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    preference === 'auto' ? (systemDark ? 'dark' : 'light') : preference;

  useEffect(() => {
    const root = document.documentElement;
    if (preference === 'auto') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', preference);
    }
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // ignore
    }
  }, [preference]);

  const toggleTheme = useCallback(() => {
    setPreference((prev) => {
      const currentlyDark = prev === 'auto' ? systemDark : prev === 'dark';
      return currentlyDark ? 'light' : 'dark';
    });
  }, [systemDark]);

  return { preference, resolvedTheme, setPreference, toggleTheme };
}
