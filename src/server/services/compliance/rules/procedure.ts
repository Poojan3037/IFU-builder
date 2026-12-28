import { SECTION_CATALOGUE, SECTION_ORDER } from "@/features/sections/catalogue";
import { isStepEmpty, type Procedure, type ProcedureStep } from "@/features/sections/procedures";
import { isProcedureField } from "@/features/sections/types";

import type { ComplianceRule, IfuDocumentSnapshot } from "../types";
import { isApplicable, sectionText } from "./helpers";

/** Full stops after these don't end a sentence. */
const ABBREVIATIONS = /\b(?:e\.g|i\.e|approx|no|fig|vs|dr|max|min|etc|ref)\.$/i;
const SENTENCE_BREAK = /[.!?।](?=\s+\p{L})/gu;
const SEQUENCE_WORDS = /\b(?:and then|, then|after that)\b/i;

/** Advisory heuristic: a second sentence, or sequence words, usually means a second action. [verify] */
export const seemsToHaveSeveralActions = (instruction: string): boolean => {
  const text = instruction.trim();
  if (SEQUENCE_WORDS.test(text)) return true;
  return [...text.matchAll(SENTENCE_BREAK)].some((match) => !ABBREVIATIONS.test(text.slice(0, match.index + 1)));
};

const MAX_LISTED = 5;

/** "steps 2 and 4", or with several Procedures "“Start up” step 2". Numbers match the exported document. */
const describeSteps = (procedures: Procedure[], matches: (step: ProcedureStep) => boolean): string => {
  const found = procedures.flatMap((procedure, index) =>
    procedure.steps.flatMap((step, stepIndex) => {
      if (!matches(step)) return [];
      return [procedures.length > 1 ? `“${procedure.name.trim() || `Procedure ${index + 1}`}” step ${stepIndex + 1}` : `step ${stepIndex + 1}`];
    }),
  );
  const extra = found.length - MAX_LISTED;
  return extra > 0 ? `${found.slice(0, MAX_LISTED).join(", ")} and ${extra} more` : found.join(", ");
};

/** IN-PROC-001…003 fan out per procedure field. They skip a Released Version's legacy text, which has no Steps. */
const fieldRules: ComplianceRule[] = SECTION_ORDER.flatMap((sectionKey) =>
  SECTION_CATALOGUE[sectionKey].fields.filter(isProcedureField).flatMap<ComplianceRule>((field) => {
    const proceduresOf = (doc: IfuDocumentSnapshot) => doc.sections[sectionKey]?.procedures[field.key] ?? [];
    const isLegacy = (doc: IfuDocumentSnapshot) => {
      const section = doc.sections[sectionKey];
      return section?.fields[field.key] !== undefined && section.procedures[field.key] === undefined;
    };
    const hasNoInstruction = (step: ProcedureStep) => step.instruction.trim() === "";
    const hasNoSteps = (procedure: Procedure) => procedure.steps.every(isStepEmpty);
    const hasSeveralActions = (step: ProcedureStep) => seemsToHaveSeveralActions(step.instruction);

    const rules: ComplianceRule[] = [
      {
        id: "IN-PROC-001",
        severity: "BLOCKING",
        // An untouched section is already reported once by IN-GEN-001.
        appliesWhen: (doc) => isApplicable(doc, sectionKey) && !isLegacy(doc) && sectionText(doc, sectionKey).trim() !== "",
        check: (doc) => {
          const procedures = proceduresOf(doc);
          return procedures.length > 0 && procedures.every((procedure) => !hasNoSteps(procedure) && !procedure.steps.some(hasNoInstruction));
        },
        title: `“${field.label}” has missing steps`,
        message: (doc) => {
          const procedures = proceduresOf(doc);
          return procedures.length === 0 || procedures.some(hasNoSteps)
            ? `Add at least one step to every procedure in “${field.label}”.`
            : `Write an instruction for ${describeSteps(procedures, hasNoInstruction)} in “${field.label}”, or delete it.`;
        },
        sectionKey,
        fieldKey: field.key,
        reference: "MDR 2017, Rule 44 [verify]",
      },
      {
        id: "IN-PROC-003",
        severity: "ADVISORY",
        appliesWhen: (doc) => isApplicable(doc, sectionKey) && proceduresOf(doc).length > 0,
        check: (doc) => !proceduresOf(doc).some((procedure) => procedure.steps.some(hasSeveralActions)),
        title: `Some steps in “${field.label}” may contain several actions`,
        message: (doc) => `Use one action per step so users don't miss any. Check ${describeSteps(proceduresOf(doc), hasSeveralActions)}.`,
        sectionKey,
        fieldKey: field.key,
        reference: "Usability heuristic",
      },
    ];

    if (field.multiple) {
      rules.push({
        id: "IN-PROC-002",
        severity: "ADVISORY",
        appliesWhen: (doc) => isApplicable(doc, sectionKey) && proceduresOf(doc).some((procedure) => !hasNoSteps(procedure)),
        check: (doc) => !proceduresOf(doc).some((procedure) => procedure.steps.length === 1 && !hasNoSteps(procedure)),
        title: `A procedure in “${field.label}” has only one step`,
        message: "Check that the whole task is described, with a separate step for each action.",
        sectionKey,
        fieldKey: field.key,
        reference: "Usability heuristic",
      });
    }
    return rules;
  }),
);

const directionsOf = (doc: IfuDocumentSnapshot) => Object.values(doc.sections.instructions_for_use?.procedures ?? {}).flat();

export const procedureRules: ComplianceRule[] = [
  ...fieldRules,
  {
    id: "IN-PROC-004",
    severity: "ADVISORY",
    appliesWhen: (doc) =>
      doc.profile.isLayUser === true && isApplicable(doc, "instructions_for_use") && directionsOf(doc).some((procedure) => !procedure.steps.every(isStepEmpty)),
    check: (doc) => directionsOf(doc).some((procedure) => procedure.steps.some((step) => step.picture !== null)),
    title: "No step has a picture",
    message: "Home users follow pictures more easily than text. Add a picture to the steps that are hardest to describe.",
    sectionKey: "instructions_for_use",
    fieldKey: "steps",
    reference: "Usability heuristic",
  },
];
