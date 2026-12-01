import { create } from 'zustand';

export type Locale = 'en' | 'pt-BR';

const STORAGE_KEY = 'lifeos-locale';

function normalizeLocale(value: string | null | undefined): Locale {
  if (!value) return 'en';
  const v = value.toLowerCase();
  if (v.startsWith('pt')) return 'pt-BR';
  return 'en';
}

function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  return normalizeLocale(window.localStorage.getItem(STORAGE_KEY));
}

function applyLocale(locale: Locale) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale === 'pt-BR' ? 'pt-BR' : 'en';
  }
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, locale);
  }
}

interface LocaleState {
  locale: Locale;
  setLocale: (locale: string) => void;
}

export const useLocaleStore = create<LocaleState>((set) => ({
  locale: getInitialLocale(),
  setLocale: (value) => {
    const locale = normalizeLocale(value);
    applyLocale(locale);
    set({ locale });
  },
}));

// Apply on load
applyLocale(getInitialLocale());
