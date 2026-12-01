'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

/**
 * Keeps the React shell (document <html lang>, iframe title) in sync with the language chosen inside the
 * embedded game. The game owns the setting (LocalStorage key `ur_language`) and posts `ur:language` messages.
 * New users always start in English; the browser/OS language is intentionally never consulted.
 */
export type ShellLanguage = 'en' | 'ko';

const STORAGE_KEY = 'ur_language';
const DEFAULT_LANGUAGE: ShellLanguage = 'en';

function normalize(value: unknown): ShellLanguage {
  return value === 'ko' || value === 'en' ? value : DEFAULT_LANGUAGE;
}

function readStored(): ShellLanguage {
  try {
    return normalize(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

const LanguageContext = createContext<ShellLanguage>(DEFAULT_LANGUAGE);

export function useShellLanguage(): ShellLanguage {
  return useContext(LanguageContext);
}

export function LanguageProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [language, setLanguage] = useState<ShellLanguage>(DEFAULT_LANGUAGE);

  useEffect(() => {
    setLanguage(readStored());
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin && event.origin !== 'null') return;
      const data = event.data as { type?: unknown; language?: unknown } | null;
      if (data && data.type === 'ur:language') setLanguage(normalize(data.language));
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setLanguage(normalize(event.newValue));
    };
    window.addEventListener('message', onMessage);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>;
}
