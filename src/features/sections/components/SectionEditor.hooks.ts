"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import type { SectionKey } from "@/features/ifu-wizard/types";

import { markSectionCompleteAction } from "../actions";
import { SECTION_CATALOGUE } from "../catalogue";
import { getProcedureErrors, type ProcedureErrors } from "../procedure-schema";
import { withEditableDefaults } from "../procedures";
import { buildSectionContentSchema } from "../schema";
import { validateStructured, type StructuredErrors } from "../structured";
import { isProcedureField, isRichTextField } from "../types";
import { useSectionsStore } from "./SectionsStore.context";

/** Previous section and the next destination after "Mark Complete" (FR-S3-06). */
export const useSectionNeighbours = (documentId: string, sectionKey: SectionKey, applicable: SectionKey[]) => {
  const { complete } = useSectionsStore();
  const index = applicable.indexOf(sectionKey);
  const previous = index > 0 ? applicable[index - 1] : null;
  const ordered = [...applicable.slice(index + 1), ...applicable.slice(0, index)];
  const nextIncomplete = ordered.find((key) => !complete[key]) ?? null;

  return {
    previousHref: previous ? `/ifu/${documentId}/sections/${previous}` : null,
    nextHref: nextIncomplete ? `/ifu/${documentId}/sections/${nextIncomplete}` : `/ifu/${documentId}/compliance`,
    isLastStop: nextIncomplete === null,
  };
};

/** Arriving from a compliance deep link focuses the field (rich-text or structured) it points at (FR-CMP-04). */
export const useFocusField = (focusField?: string) => {
  // Runs once on arrival; the editors mount in the same commit, so the element exists by now.
  useEffect(() => {
    if (!focusField) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(`field-${focusField}`) ?? document.getElementById(`structured-${focusField}`);
      target?.focus();
      target?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusField]);
};

interface UseSectionCompletionOptions {
  documentId: string;
  sectionKey: SectionKey;
  nextHref: string;
  onSaved: () => void;
}

/** Validates minimum content, saves + marks the section complete on the server, then moves on. */
export const useSectionCompletion = ({ documentId, sectionKey, nextHref, onSaved }: UseSectionCompletionOptions) => {
  const router = useRouter();
  const { fields, procedures, structured, setComplete } = useSectionsStore();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [structuredErrors, setStructuredErrors] = useState<StructuredErrors>({});
  /** Step errors are live once completion was attempted, so each one clears as soon as it is fixed. */
  const [hasAttempted, setHasAttempted] = useState(false);
  const [isBursting, setIsBursting] = useState(false);
  const [isPending, startTransition] = useTransition();

  const def = SECTION_CATALOGUE[sectionKey];
  const richTextFields = def.fields.filter(isRichTextField);
  const procedureFields = def.fields.filter(isProcedureField);
  const currentProcedures = Object.fromEntries(
    procedureFields.map((field) => [field.key, withEditableDefaults(field.key, procedures[sectionKey]?.[field.key])]),
  );
  const liveErrors: ProcedureErrors = Object.assign({}, ...procedureFields.map((field) => getProcedureErrors(field, currentProcedures[field.key])));

  const showErrors = (nextFieldErrors: Record<string, string>, nextStructuredErrors: StructuredErrors) => {
    setFieldErrors(nextFieldErrors);
    setStructuredErrors(nextStructuredErrors);
    toast.error("A few fields need more detail before this section is complete.");
    // The messages render first; then the first invalid control in reading order takes focus.
    requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>('[aria-labelledby="section-title"] [aria-invalid="true"]');
      target?.focus();
      target?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  };

  const complete = () => {
    setHasAttempted(true);
    const values = Object.fromEntries(richTextFields.map((f) => [f.key, fields[sectionKey]?.[f.key] ?? ""]));
    const result = buildSectionContentSchema(richTextFields).safeParse(values);
    const nextFieldErrors: Record<string, string> = {};
    if (!result.success) {
      for (const issue of result.error.issues) nextFieldErrors[String(issue.path[0])] ??= issue.message;
    }
    const nextStructuredErrors = validateStructured(def.structured, structured);

    if (Object.keys(nextFieldErrors).length > 0 || Object.keys(liveErrors).length > 0 || Object.keys(nextStructuredErrors).length > 0) {
      showErrors(nextFieldErrors, nextStructuredErrors);
      return;
    }
    setFieldErrors({});
    setStructuredErrors({});

    startTransition(async () => {
      const response = await markSectionCompleteAction({
        documentId,
        sectionKey,
        fields: fields[sectionKey] ?? {},
        procedures: currentProcedures,
        structured,
      }).catch(() => null);
      if (!response?.success) {
        // The server re-validates; surface its per-field messages the same way as the client's.
        const serverErrors = response?.error.fieldErrors ?? {};
        const serverFieldErrors: Record<string, string> = {};
        const serverStructured: StructuredErrors = {};
        for (const [key, messages] of Object.entries(serverErrors)) {
          if (def.fields.some((f) => f.key === key)) serverFieldErrors[key] = messages[0];
          else serverStructured[key as keyof StructuredErrors] = messages[0];
        }
        if (Object.keys(serverErrors).length > 0) showErrors(serverFieldErrors, serverStructured);
        else toast.error(response?.error.message ?? "Couldn't save this section. Please try again.");
        return;
      }

      setComplete(sectionKey, true);
      onSaved();
      setIsBursting(true);
      toast.success(`${def.title} marked complete`);
      setTimeout(() => router.push(nextHref), 650);
    });
  };

  const clearFieldError = (key: string) =>
    setFieldErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

  return {
    fieldErrors,
    procedureErrors: hasAttempted ? liveErrors : {},
    structuredErrors,
    isBursting,
    isSaving: isPending,
    complete,
    clearFieldError,
  };
};
