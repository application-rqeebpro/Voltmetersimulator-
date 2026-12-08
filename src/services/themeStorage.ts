import { useEffect, useState, useCallback } from 'react';

export type AppTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'mechatronics_theme_v2';
const THEME_EVENT = 'mechatronics-theme-change';

export function getSavedTheme(): AppTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return 'dark';
    return 'light';
  } catch {
    return 'light';
  }
}

export function applyThemeToDocument(theme: AppTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', theme === 'dark' ? '#040915' : '#f4f7fb');
  }
}

export function setAppTheme(theme: AppTheme): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage quota errors
    }
    applyThemeToDocument(theme);
    window.dispatchEvent(new CustomEvent<AppTheme>(THEME_EVENT, { detail: theme }));
  }
}

export function toggleAppTheme(): AppTheme {
  const next: AppTheme = getSavedTheme() === 'light' ? 'dark' : 'light';
  setAppTheme(next);
  return next;
}

export function initializeTheme(): AppTheme {
  const initial = getSavedTheme();
  applyThemeToDocument(initial);
  return initial;
}

export function useAppTheme() {
  const [theme, setThemeState] = useState<AppTheme>(() => getSavedTheme());

  useEffect(() => {
    const handleSync = (event: Event) => {
      const customEvent = event as CustomEvent<AppTheme>;
      if (customEvent.detail === 'light' || customEvent.detail === 'dark') {
        setThemeState(customEvent.detail);
      } else {
        setThemeState(getSavedTheme());
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) {
        const synced = getSavedTheme();
        applyThemeToDocument(synced);
        setThemeState(synced);
      }
    };

    window.addEventListener(THEME_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setTheme = useCallback((next: AppTheme) => {
    setAppTheme(next);
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = toggleAppTheme();
    setThemeState(next);
    return next;
  }, []);

  return {
    theme,
    isDark: theme === 'dark',
    isLight: theme === 'light',
    setTheme,
    toggleTheme,
  };
}
