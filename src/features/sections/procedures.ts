import type { ProcedureFieldDef } from "./types";

/** Illustrates a Step. The file itself is stored privately and never changes. */
export interface StepPicture {
  id: string;
  width: number;
  height: number;
  /** Describes the picture; printed beneath it so it also reaches people who can't see it. */
  alt: string;
}

/** One action the device's user performs. All text is plain text; optional parts are "" (or null for the picture) when absent. */
export interface ProcedureStep {
  id: string;
  instruction: string;
  warning: string;
  caution: string;
  expectedResult: string;
  picture: StepPicture | null;
}

export interface Procedure {
  id: string;
  /** Only required once a field holds two or more Procedures. */
  name: string;
  steps: ProcedureStep[];
}

export type StepTextKey = Exclude<keyof ProcedureStep, "id" | "picture">;
export type StepExtraKey = Exclude<StepTextKey, "instruction">;

export const PROCEDURE_LIMITS = { procedures: 10, steps: 50, name: 80, instruction: 500, extra: 300, alt: 200, lines: 12 } as const;

/** Drafts may exceed the limits above (converted text is flagged, never cut), so they only get size caps. */
export const PROCEDURE_DRAFT_CAPS = { procedures: 20, steps: 5_000, text: 10_000, fieldTotal: 100_000 } as const;

export const createStep = (id: string, instruction = ""): ProcedureStep => ({ id, instruction, warning: "", caution: "", expectedResult: "", picture: null });

/** Deterministic ids, so the server render and the browser agree on an untouched field. */
export const createDefaultProcedures = (fieldKey: string): Procedure[] => [
  { id: `${fieldKey}-1`, name: "", steps: [createStep(`${fieldKey}-1-1`)] },
];

/** Changes are functions of the latest content, so a slow upload never overwrites newer typing. */
export type ProcedureUpdate = (procedures: Procedure[]) => Procedure[];

/** The editor always shows at least one Procedure with one Step to type into. */
export const withEditableDefaults = (fieldKey: string, procedures: Procedure[] | undefined): Procedure[] => {
  if (!procedures || procedures.length === 0) return createDefaultProcedures(fieldKey);
  return procedures.map((procedure) => (procedure.steps.length > 0 ? procedure : { ...procedure, steps: [createStep(`${procedure.id}-1`)] }));
};

const stepTexts = (step: ProcedureStep) => [step.warning, step.caution, step.instruction, step.expectedResult];

export const isStepEmpty = (step: ProcedureStep): boolean => step.picture === null && stepTexts(step).every((text) => text.trim() === "");

/** Plain text of every part, for phrase and readability checks. */
export const proceduresToText = (procedures: Procedure[]): string =>
  procedures
    .flatMap((procedure) => [procedure.name, ...procedure.steps.flatMap(stepTexts)])
    .map((text) => text.trim())
    .filter(Boolean)
    .join("\n");

/** Whether the author has written or added anything. */
export const hasProcedureContent = (procedures: Procedure[]): boolean =>
  procedures.some((procedure) => procedure.name.trim() !== "" || !procedure.steps.every(isStepEmpty));

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const asText = (value: unknown) => (typeof value === "string" ? value : "");

const asSize = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value > 0 ? value : 1);

const parsePicture = (raw: unknown): StepPicture | null =>
  isRecord(raw) && typeof raw.id === "string" ? { id: raw.id, width: asSize(raw.width), height: asSize(raw.height), alt: asText(raw.alt) } : null;

/** Defensive parse of stored JSON: malformed parts become empty instead of breaking the document. */
export const parseStoredProcedures = (raw: unknown[], field: ProcedureFieldDef): Procedure[] =>
  raw.filter(isRecord).map((procedure, index) => {
    const id = asText(procedure.id) || `${field.key}-${index + 1}`;
    const steps = Array.isArray(procedure.steps) ? procedure.steps.filter(isRecord) : [];
    return {
      id,
      name: asText(procedure.name),
      steps: steps.map((step, stepIndex) => ({
        id: asText(step.id) || `${id}-${stepIndex + 1}`,
        instruction: asText(step.instruction),
        warning: asText(step.warning),
        caution: asText(step.caution),
        expectedResult: asText(step.expectedResult),
        picture: parsePicture(step.picture),
      })),
    };
  });
