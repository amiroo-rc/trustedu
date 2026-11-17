import { useMemo } from 'react';
import { usePreferences } from '@/app/preferences';
import type { Locale, LocalizedText } from '@/domain/types';
import { de } from './de';
import { en, type Dict } from './en';

const DICTS: Record<Locale, Dict> = { en, de };

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

/** Every valid translation key, checked at compile time. */
export type TKey = Leaves<Dict>;
export type Params = Record<string, string | number>;

function lookup(dict: Dict, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === 'string' ? node : undefined;
}

function interpolate(text: string, params?: Params): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (_, k: string) => (k in params ? String(params[k]) : `{${k}}`));
}

export function translate(locale: Locale, key: string, params?: Params): string {
  const dict = DICTS[locale];
  const pluralKey = params && params.count === 1 ? `${key}_one` : null;
  const text = (pluralKey && lookup(dict, pluralKey)) ?? lookup(dict, key) ?? lookup(en, key) ?? key;
  return interpolate(text, params);
}

export function useI18n() {
  const { locale, setLocale } = usePreferences();
  return useMemo(() => {
    const nf = new Intl.NumberFormat(locale);
    const pf = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    return {
      locale,
      setLocale,
      /** Typed keys. */
      t: (key: TKey, params?: Params) => translate(locale, key, params),
      /** Dynamic keys (e.g. evidence codes); falls back to the key. */
      tx: (key: string, params?: Params) => translate(locale, key, params),
      pick: (text: LocalizedText) => text[locale],
      num: (n: number) => nf.format(n),
      pct: (n: number) => pf.format(n),
      seconds: (ms: number | null) => (ms == null ? '–' : `${nf.format(Math.round(ms / 100) / 10)} s`),
      ago: (at: number | null) => {
        if (at == null) return '–';
        const diff = (at - Date.now()) / 1000;
        const abs = Math.abs(diff);
        if (abs < 60) return rtf.format(Math.round(diff), 'second');
        if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
        if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
        return rtf.format(Math.round(diff / 86400), 'day');
      },
    };
  }, [locale, setLocale]);
}

export type I18n = ReturnType<typeof useI18n>;
