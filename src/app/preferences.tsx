import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Locale } from '@/domain/types';

export type Theme = 'system' | 'light' | 'dark';

interface Preferences {
  locale: Locale;
  theme: Theme;
  setLocale: (l: Locale) => void;
  setTheme: (t: Theme) => void;
}

const KEY = 'trustedu.prefs.v1';
const PreferencesContext = createContext<Preferences | null>(null);

function initial(): { locale: Locale; theme: Theme } {
  let stored: Partial<{ locale: Locale; theme: Theme }> = {};
  try {
    stored = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    /* ignore */
  }
  const browserLocale: Locale = typeof navigator !== 'undefined' && navigator.language?.startsWith('de') ? 'de' : 'en';
  return { locale: stored.locale ?? browserLocale, theme: stored.theme ?? 'system' };
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
    const root = document.documentElement;
    root.lang = state.locale;
    if (state.theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', state.theme);
  }, [state]);

  const setLocale = useCallback((locale: Locale) => setState((s) => ({ ...s, locale })), []);
  const setTheme = useCallback((theme: Theme) => setState((s) => ({ ...s, theme })), []);
  const value = useMemo(() => ({ ...state, setLocale, setTheme }), [state, setLocale, setTheme]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): Preferences {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}
