import { useCallback } from 'react';
import { useLocaleStore, type Locale } from '../store/locale';
import { en } from './locales/en';
import { ptBR } from './locales/pt-BR';

type Dict = typeof en;
const dictionaries: Record<Locale, Dict> = {
  en,
  'pt-BR': ptBR as unknown as Dict,
};

function getByPath(obj: unknown, path: string): string | undefined {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const val = params[key];
    return val === undefined ? `{${key}}` : String(val);
  });
}

export function translate(locale: Locale, key: string, params?: Record<string, string | number>): string {
  const dict = dictionaries[locale] ?? dictionaries.en;
  const value = getByPath(dict, key) ?? getByPath(dictionaries.en, key) ?? key;
  return interpolate(value, params);
}

export function getLocale(): Locale {
  return useLocaleStore.getState().locale;
}

export function t(key: string, params?: Record<string, string | number>): string {
  return translate(getLocale(), key, params);
}

export function useI18n() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const tf = useCallback(
    (key: string, params?: Record<string, string | number>) => translate(locale, key, params),
    [locale],
  );
  return { locale, setLocale, t: tf };
}

export type { Locale };
