import { z } from "zod";

import { MAX_PICTURE_SIDE } from "@/features/pictures/constants";

import { PROCEDURE_DRAFT_CAPS as CAPS, PROCEDURE_LIMITS as LIMITS, type Procedure, proceduresToText } from "./procedures";
import type { ProcedureFieldDef } from "./types";

const idSchema = z.string().min(1).max(64);
const draftText = z.string().max(CAPS.text);

const pictureSchema = z.object({
  id: idSchema,
  width: z.number().int().min(1).max(MAX_PICTURE_SIDE),
  height: z.number().int().min(1).max(MAX_PICTURE_SIDE),
  alt: draftText,
});

/** Draft saves accept unfinished and over-long Steps, within size caps that protect storage. */
export const procedureDraftSchema = z
  .array(
    z.object({
      id: idSchema,
      name: z.string().max(CAPS.text),
      steps: z
        .array(
          z.object({
            id: idSchema,
            instruction: draftText,
            warning: draftText,
            caution: draftText,
            expectedResult: draftText,
            picture: pictureSchema.nullable(),
          }),
        )
        .max(CAPS.steps),
    }),
  )
  .max(CAPS.procedures)
  .refine((procedures) => proceduresToText(procedures).length <= CAPS.fieldTotal, { message: "This is too long to save. Shorten some steps." });

/** The line cap keeps a Step short enough to fit on one page, so it never has to split. */
const limited = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} is limited to ${max} characters`)
    .refine((text) => text.split("\n").length <= LIMITS.lines, `${label} is limited to ${LIMITS.lines} lines`);

/** "Mark Complete" rules, shared by the editor and the Server Action. */
export const buildProcedureSchema = (field: ProcedureFieldDef) =>
  z
    .array(
      z.object({
        id: idSchema,
        name: limited("The name", LIMITS.name),
        steps: z
          .array(
            z.object({
              id: idSchema,
              instruction: limited("An instruction", LIMITS.instruction).refine((text) => text !== "", "Write what the user should do, or delete this step"),
              warning: limited("A warning", LIMITS.extra),
              caution: limited("A caution", LIMITS.extra),
              expectedResult: limited("An expected result", LIMITS.extra),
              picture: pictureSchema
                .extend({ alt: limited("A picture description", LIMITS.alt).refine((text) => text !== "", "Describe what the picture shows") })
                .nullable(),
            }),
          )
          .min(1, "Add at least one step")
          .max(LIMITS.steps, `Use at most ${LIMITS.steps} steps. Move some into another procedure or section.`),
      }),
    )
    .min(1, `${field.label} needs at least one step`)
    .max(field.multiple ? LIMITS.procedures : 1, field.multiple ? `Use at most ${LIMITS.procedures} procedures` : "Only one procedure is allowed here")
    .superRefine((procedures, ctx) => {
      if (procedures.length < 2) return;
      procedures.forEach((procedure, index) => {
        if (procedure.name === "") ctx.addIssue({ code: "custom", message: "Name each procedure, for example “Start up”", path: [index, "name"] });
      });
    });

export const isProcedureFieldValid = (field: ProcedureFieldDef, procedures: Procedure[] | undefined): boolean =>
  buildProcedureSchema(field).safeParse(procedures ?? []).success;

/** Keyed by Procedure or Step id plus the property, so messages follow an item when it is reordered. */
export type ProcedureErrors = Record<string, string>;

export const procedureErrorKey = (id: string, property: string) => `${id}.${property}`;

export const getProcedureErrors = (field: ProcedureFieldDef, procedures: Procedure[]): ProcedureErrors => {
  const result = buildProcedureSchema(field).safeParse(procedures);
  if (result.success) return {};
  const errors: ProcedureErrors = {};
  for (const issue of result.error.issues) {
    const [procedureIndex, property, stepIndex, stepProperty] = issue.path;
    const procedure = typeof procedureIndex === "number" ? procedures[procedureIndex] : undefined;
    const step = typeof stepIndex === "number" ? procedure?.steps[stepIndex] : undefined;
    const key = step
      ? procedureErrorKey(step.id, String(stepProperty))
      : procedure
        ? procedureErrorKey(procedure.id, String(property))
        : field.key;
    errors[key] ??= issue.message;
  }
  return errors;
};
