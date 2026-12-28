import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { createT } from "./index";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "./types";

/** The request's UI language, from the preference cookie (FR-GLB-01 language switcher). */
export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
});

export const getT = async () => createT(await getLocale());
