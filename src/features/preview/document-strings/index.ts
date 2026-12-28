import { enDocument } from "./en";
import { hiDocument } from "./hi";
import type { DocumentLocale, DocumentStrings } from "./types";

const DOCUMENT_STRINGS: Record<DocumentLocale, DocumentStrings> = { en: enDocument, hi: hiDocument };

export const getDocumentStrings = (locale: DocumentLocale): DocumentStrings => DOCUMENT_STRINGS[locale];

export { DOCUMENT_LOCALES, type DocumentLocale, type DocumentStrings } from "./types";
