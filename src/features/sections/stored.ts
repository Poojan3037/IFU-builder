import type { DocumentStatus, SectionKey } from "@/features/ifu-wizard/types";

import { SECTION_CATALOGUE } from "./catalogue";
import { convertLegacyProcedure } from "./procedure-conversion";
import { hasProcedureContent, parseStoredProcedures, type Procedure } from "./procedures";
import type { StructuredValues } from "./schema";
import { EMPTY_STRUCTURED } from "./structured";
import { isHtmlEmpty, textToHtml } from "./text";
import { isProcedureField } from "./types";

/** `IfuSection.fields` holds `{ [fieldKey]: html | Procedure[], _structured: {...}, _needsReview?: true }`. */
export const STRUCTURED_FIELD_KEY = "_structured";
/** Set while Steps converted from legacy text have not been reviewed and marked complete by the author. */
export const NEEDS_REVIEW_KEY = "_needsReview";

export interface SectionContent {
  /** Rich-text HTML, including legacy procedure text of a Released Version (ADR-0001). */
  fields: Record<string, string>;
  procedures: Record<string, Procedure[]>;
  isComplete: boolean;
  needsReview: boolean;
}

export type SectionContentMap = Partial<Record<SectionKey, SectionContent>>;

export interface StoredSectionRow {
  key: SectionKey;
  fields: unknown;
  isComplete: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

const numberOrNull = (value: unknown): number | null | undefined =>
  value === null ? null : typeof value === "number" && Number.isFinite(value) ? value : undefined;

/** Defensive parse: stored JSON is untrusted-by-shape, so bad values fall back to "unset". */
const parseStructured = (raw: unknown): Partial<StructuredValues> => {
  if (!isRecord(raw)) return {};
  const parsed: Partial<StructuredValues> = {};
  const tempMin = numberOrNull(raw.tempMin);
  const tempMax = numberOrNull(raw.tempMax);
  const humidity = numberOrNull(raw.humidity);
  const shelfLifeMonths = numberOrNull(raw.shelfLifeMonths);
  if (tempMin !== undefined) parsed.tempMin = tempMin;
  if (tempMax !== undefined) parsed.tempMax = tempMax;
  if (humidity !== undefined) parsed.humidity = humidity;
  if (shelfLifeMonths !== undefined) parsed.shelfLifeMonths = shelfLifeMonths;
  if (typeof raw.lightSensitive === "boolean") parsed.lightSensitive = raw.lightSensitive;
  if (raw.sterilisationMethod === null || typeof raw.sterilisationMethod === "string") parsed.sterilisationMethod = raw.sterilisationMethod;
  return parsed;
};

/** True when a procedure field still holds rich text from before Steps existed. */
export const hasLegacyProcedureText = (key: SectionKey, raw: unknown): boolean =>
  isRecord(raw) &&
  SECTION_CATALOGUE[key].fields.some((field) => {
    const value = raw[field.key];
    return isProcedureField(field) && typeof value === "string" && !isHtmlEmpty(value);
  });

export const isMarkedForReview = (raw: unknown): boolean => isRecord(raw) && raw[NEEDS_REVIEW_KEY] === true;

/** Whether a stored section holds anything the author wrote. */
export const hasWrittenContent = (key: SectionKey, raw: unknown): boolean =>
  isRecord(raw) &&
  SECTION_CATALOGUE[key].fields.some((field) => {
    const value = raw[field.key];
    if (typeof value === "string") return value.trim() !== "";
    return isProcedureField(field) && Array.isArray(value) && hasProcedureContent(parseStoredProcedures(value, field));
  });

/**
 * Turns stored rows into section content plus the document-wide structured values.
 * Device description is pre-filled from Step 1 until the user has saved that field (FR S1 "Brief description").
 * Legacy procedure text becomes Steps the author must review, except in a Released Version, which never changes (ADR-0001).
 */
export const readSections = (rows: StoredSectionRow[], briefDescription: string, status: DocumentStatus) => {
  const content: SectionContentMap = {};
  let structured: StructuredValues = { ...EMPTY_STRUCTURED };

  for (const row of rows) {
    const raw = isRecord(row.fields) ? row.fields : {};
    const fields: Record<string, string> = {};
    const procedures: Record<string, Procedure[]> = {};
    for (const field of SECTION_CATALOGUE[row.key].fields) {
      const value = raw[field.key];
      if (isProcedureField(field) && Array.isArray(value)) procedures[field.key] = parseStoredProcedures(value, field);
      else if (typeof value !== "string") continue;
      else if (isProcedureField(field) && status !== "COMPLETED") procedures[field.key] = convertLegacyProcedure(field.key, value);
      else fields[field.key] = value;
    }
    const needsReview = status !== "COMPLETED" && (isMarkedForReview(raw) || hasLegacyProcedureText(row.key, raw));
    content[row.key] = { fields, procedures, isComplete: row.isComplete && !needsReview, needsReview };
    structured = { ...structured, ...parseStructured(raw[STRUCTURED_FIELD_KEY]) };
  }

  const description = content.device_description;
  if (briefDescription.trim() !== "" && description?.fields.description === undefined) {
    content.device_description = {
      fields: { ...description?.fields, description: textToHtml(briefDescription) },
      procedures: {},
      isComplete: description?.isComplete ?? false,
      needsReview: false,
    };
  }

  return { content, structured };
};
