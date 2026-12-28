import type { LicenceType, SectionKey } from "@/features/ifu-wizard/types";
import type { SymbolId } from "@/features/export/symbols";

import type { StepLabels } from "../types";

/** Output language of the IFU document itself (FR-EXP-02). User-written content is printed as written. */
export type DocumentLocale = "en" | "hi";

export const DOCUMENT_LOCALES: { value: DocumentLocale; label: string }[] = [
  { value: "en", label: "English (default)" },
  { value: "hi", label: "Hindi (हिन्दी)" },
];

/** Every fixed string printed in the IFU (preview and PDF), per language. */
export interface DocumentStrings {
  htmlLang: string;
  instructionsForUse: string;
  modelPrefix: string;
  readCarefully: string;
  documentIssued: (version: string, date: string) => string;
  pageOf: (page: number, total: number) => string;
  continued: string;
  logo: string;
  draft: string;
  sectionTitles: Record<SectionKey, string>;
  /** Keyed `${sectionKey}.${fieldKey}`; missing keys fall back to the catalogue's English label. */
  fieldLabels: Record<string, string>;
  manufacturer: string;
  importer: string;
  customerCare: string;
  licenceNumberLabels: Record<LicenceType, string>;
  procedure: StepLabels;
  structured: {
    sterilisationMethodLabel: string;
    sterilisedUsing: (method: string) => string;
    validatedMethod: string;
    methodPhrases: Record<string, string>;
    storageLabel: string;
    storeBetween: (min: number, max: number) => string;
    storeAtOrBelow: (max: number) => string;
    storeAtOrAbove: (min: number) => string;
    humidity: (percent: number) => string;
    protectFromLight: string;
    shelfLifeLabel: string;
    shelfLife: (months: number) => string;
  };
  cover: {
    manufacturer: string;
    importer: string;
    version: string;
    issueDate: string;
    riskClass: (riskClass: string) => string;
  };
  glossary: {
    title: string;
    intro: string;
    symbols: Partial<Record<SymbolId, { label: string; meaning: string }>>;
  };
}
