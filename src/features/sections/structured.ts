import { STERILISATION_METHODS } from "./constants";
import type { StructuredValues } from "./schema";
import type { SectionStructuredKind } from "./types";

export const EMPTY_STRUCTURED: StructuredValues = {
  tempMin: null,
  tempMax: null,
  humidity: null,
  lightSensitive: false,
  sterilisationMethod: null,
  shelfLifeMonths: null,
};

const KEYS_BY_KIND: Record<SectionStructuredKind, (keyof StructuredValues)[]> = {
  storage: ["tempMin", "tempMax", "humidity", "lightSensitive"],
  shelfLife: ["shelfLifeMonths"],
  sterilisation: ["sterilisationMethod"],
};

/** Structured keys a section owns, so one section's save can never overwrite another's values. */
export const getStructuredKeys = (kinds: SectionStructuredKind[] = []): (keyof StructuredValues)[] =>
  kinds.flatMap((kind) => KEYS_BY_KIND[kind]);

export const pickStructured = (values: StructuredValues, kinds: SectionStructuredKind[] = []): Partial<StructuredValues> =>
  Object.fromEntries(getStructuredKeys(kinds).map((key) => [key, values[key]]));

export const getSterilisationMethodLabel = (method: string): string =>
  STERILISATION_METHODS.find((m) => m.value === method)?.label ?? method;

export type StructuredErrors = Partial<Record<keyof StructuredValues, string>>;

/** "Mark Complete" rules for structured inputs, shared by the form and the Server Action (FR-S3-06). */
export const validateStructured = (kinds: SectionStructuredKind[] = [], values: StructuredValues): StructuredErrors => {
  const errors: StructuredErrors = {};
  if (kinds.includes("storage")) {
    if (values.tempMin === null) errors.tempMin = "Enter a minimum temperature";
    if (values.tempMax === null) errors.tempMax = "Enter a maximum temperature";
    if (values.tempMin !== null && values.tempMax !== null && values.tempMin > values.tempMax) errors.tempMax = "Must be at least the minimum";
  }
  if (kinds.includes("shelfLife") && values.shelfLifeMonths === null) errors.shelfLifeMonths = "Enter the shelf life";
  if (kinds.includes("sterilisation") && !values.sterilisationMethod) errors.sterilisationMethod = "Choose a sterilisation method";
  return errors;
};
