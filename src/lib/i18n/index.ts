import { en } from "./en";
import { hi } from "./hi";
import { DEFAULT_LOCALE, type Locale } from "./types";

export type { Locale } from "./types";
export { DEFAULT_LOCALE, LOCALES, LOCALE_COOKIE, isLocale } from "./types";

type Messages = typeof en;

type Path<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Path<T[K]>}`;
}[keyof T & string];

export type MessageKey = Path<Messages>;
export type TranslateFn = (key: MessageKey, params?: Record<string, string | number>) => string;

const CATALOGUES: Record<Locale, unknown> = { en, hi };

const lookup = (catalogue: unknown, key: string): string | undefined => {
  const value = key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], catalogue);
  return typeof value === "string" ? value : undefined;
};

/** Translator for a locale. Missing keys fall back to English, then to the key itself; `{name}` placeholders are filled from `params`. */
export const createT =
  (locale: Locale): TranslateFn =>
  (key, params) => {
    const text = lookup(CATALOGUES[locale], key) ?? lookup(en, key) ?? key;
    return params ? text.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match)) : text;
  };

/** English translator for places with no request locale (e.g. auth errors). */
export const t = createT(DEFAULT_LOCALE);
