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
    // Always apply the resolved theme attribute so CSS tokens and @custom-variant dark stay in sync
    root.setAttribute('data-theme', resolvedTheme);

    const themeColor = resolvedTheme === 'dark' ? '#1a0b3b' : '#fff3f8';
    const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    if (metas.length > 0) {
      metas.forEach((m) => {
        m.removeAttribute('media');
        m.setAttribute('content', themeColor);
      });
    } else {
      const meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = themeColor;
      document.head.appendChild(meta);
    }

    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // ignore
    }
  }, [preference, resolvedTheme]);

  const toggleTheme = useCallback(() => {
    setPreference((prev) => {
      const currentlyDark = prev === 'auto' ? systemDark : prev === 'dark';
      return currentlyDark ? 'light' : 'dark';
    });
  }, [systemDark]);

  return { preference, resolvedTheme, setPreference, toggleTheme };
}
