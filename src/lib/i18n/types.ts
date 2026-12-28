export type Locale = "en" | "hi";

export const LOCALES: { value: Locale; label: string; short: string; htmlLang: string }[] = [
  { value: "en", label: "English", short: "EN", htmlLang: "en-IN" },
  { value: "hi", label: "हिन्दी (Hindi)", short: "हि", htmlLang: "hi-IN" },
];

export const DEFAULT_LOCALE: Locale = "en";

/** UI language preference; a plain cookie so Server Components can render in the right language. */
export const LOCALE_COOKIE = "ifu-locale";

export const isLocale = (value: unknown): value is Locale => value === "en" || value === "hi";

/** Same shape as the English catalogue, with every leaf widened to `string`. */
export type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
