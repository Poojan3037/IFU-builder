import { LICENCE_TYPE_META } from "@/features/ifu-wizard/constants";
import type { LicenceType, SectionKey } from "@/features/ifu-wizard/types";
import { SECTION_CATALOGUE } from "@/features/sections/catalogue";

import type { DocumentStrings } from "./types";

const sectionTitles = Object.fromEntries(
  Object.values(SECTION_CATALOGUE).map((section) => [section.key, section.title]),
) as Record<SectionKey, string>;

const fieldLabels = Object.fromEntries(
  Object.values(SECTION_CATALOGUE).flatMap((section) => section.fields.map((field) => [`${section.key}.${field.key}`, field.label])),
);

const licenceNumberLabels = Object.fromEntries(
  Object.entries(LICENCE_TYPE_META).map(([type, meta]) => [type, meta.numberLabel]),
) as Record<LicenceType, string>;

export const enDocument: DocumentStrings = {
  htmlLang: "en-IN",
  instructionsForUse: "Instructions for Use",
  modelPrefix: "Model",
  readCarefully: "Read all instructions, warnings and precautions carefully before use.",
  documentIssued: (version, date) => `Document ${version} · Issued ${date}`,
  pageOf: (page, total) => `Page ${page} of ${total}`,
  continued: "(continued)",
  logo: "Logo",
  draft: "DRAFT",
  sectionTitles,
  fieldLabels,
  manufacturer: "Manufacturer",
  importer: "Importer",
  customerCare: "Customer care",
  licenceNumberLabels,
  procedure: { warning: "WARNING", caution: "CAUTION", expectedResult: "Expected result" },
  structured: {
    sterilisationMethodLabel: "Sterilisation method",
    sterilisedUsing: (method) => `Sterilised using ${method}.`,
    validatedMethod: "Sterilised using a validated method.",
    methodPhrases: { EO: "ethylene oxide", GAMMA: "gamma irradiation", STEAM: "moist heat (steam)", E_BEAM: "electron beam irradiation" },
    storageLabel: "Storage conditions",
    storeBetween: (min, max) => `Store between ${min} °C and ${max} °C.`,
    storeAtOrBelow: (max) => `Store at or below ${max} °C.`,
    storeAtOrAbove: (min) => `Store at or above ${min} °C.`,
    humidity: (percent) => `Relative humidity not exceeding ${percent}%.`,
    protectFromLight: "Protect from light.",
    shelfLifeLabel: "Shelf life",
    shelfLife: (months) => `${months} months from the date of manufacture. Do not use after the use-by date.`,
  },
  cover: {
    manufacturer: "Manufacturer",
    importer: "Importer",
    version: "Version",
    issueDate: "Date of issue",
    riskClass: (riskClass) => `Risk class ${riskClass}`,
  },
  glossary: {
    title: "Symbols Glossary",
    intro: "The following IS/ISO 15223-1 symbols may appear on the device, its packaging or labelling.",
    symbols: {},
  },
};
