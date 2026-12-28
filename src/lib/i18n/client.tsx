"use client";

import { createContext, useContext, type ReactNode } from "react";

import { createT, type TranslateFn } from "./index";
import { DEFAULT_LOCALE, type Locale } from "./types";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

interface I18nProviderProps {
  locale: Locale;
  children: ReactNode;
}

export const I18nProvider = ({ locale, children }: I18nProviderProps) => (
  <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
);

export const useLocale = () => useContext(LocaleContext);

/** Client-side translator for the current UI language. */
export const useT = (): TranslateFn => createT(useLocale());
