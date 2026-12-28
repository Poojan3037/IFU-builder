"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { SectionKey } from "@/features/ifu-wizard/types";

import { SECTION_CATALOGUE } from "../catalogue";
import { isProcedureFieldValid } from "../procedure-schema";
import { type ProcedureUpdate, withEditableDefaults } from "../procedures";
import { isProcedureField, type LicencePreviewInfo, type ProcedureFieldDef } from "../types";
import { useSectionAutosave } from "./SectionAutosave.hooks";
import { useFocusField, useSectionCompletion, useSectionNeighbours } from "./SectionEditor.hooks";
import { SectionEditorPresentation } from "./SectionEditor.presentation";
import { useSectionsStore } from "./SectionsStore.context";

interface SectionEditorContainerProps {
  documentId: string;
  sectionKey: SectionKey;
  applicable: SectionKey[];
  licence: LicencePreviewInfo;
  /** Field to focus when arriving from a compliance deep link. */
  focusField?: string;
}

export const SectionEditorContainer = ({ documentId, sectionKey, applicable, licence, focusField }: SectionEditorContainerProps) => {
  const router = useRouter();
  const { fields, procedures, complete, needsReview, structured, pendingUploads, setField, updateProcedures, setComplete, setStructured } = useSectionsStore();
  const [isNavigating, setIsNavigating] = useState(false);
  const definition = SECTION_CATALOGUE[sectionKey];
  const values = fields[sectionKey] ?? {};
  const procedureValues = Object.fromEntries(
    definition.fields
      .filter(isProcedureField)
      .map((field) => [field.key, withEditableDefaults(field.key, procedures[sectionKey]?.[field.key])]),
  );

  const autosave = useSectionAutosave({ documentId, sectionKey, fields: values, procedures: procedureValues, structured });
  const { previousHref, nextHref, isLastStop } = useSectionNeighbours(documentId, sectionKey, applicable);
  const completion = useSectionCompletion({ documentId, sectionKey, nextHref, onSaved: autosave.markSaved });
  useFocusField(focusField);

  const handleFieldChange = (fieldKey: string, value: string) => {
    setField(sectionKey, fieldKey, value);
    completion.clearFieldError(fieldKey);
    autosave.schedule();
    // FR-S3-09: a completed section stays complete unless emptied.
    if (complete[sectionKey] && value.trim() === "") setComplete(sectionKey, false);
  };

  const handleProceduresChange = (field: ProcedureFieldDef, update: ProcedureUpdate) => {
    updateProcedures(sectionKey, field.key, update);
    completion.clearFieldError(field.key);
    autosave.schedule();
    // Mirrors the server: an emptied or invalid Step reopens a completed section.
    if (complete[sectionKey] && !isProcedureFieldValid(field, update(procedureValues[field.key]))) setComplete(sectionKey, false);
  };

  // FR-S3-07: content saves on every navigation, so wait for the pending save before leaving.
  const handleNavigate = async (href: string) => {
    setIsNavigating(true);
    await autosave.flush();
    router.push(href);
  };

  return (
    <SectionEditorPresentation
      documentId={documentId}
      definition={definition}
      licence={licence}
      values={values}
      procedures={procedureValues}
      structured={structured}
      isComplete={complete[sectionKey] === true}
      needsReview={needsReview[sectionKey] === true}
      saveState={autosave.state}
      fieldErrors={completion.fieldErrors}
      procedureErrors={completion.procedureErrors}
      structuredErrors={completion.structuredErrors}
      isBursting={completion.isBursting}
      isBusy={completion.isSaving || isNavigating || pendingUploads > 0}
      previousHref={previousHref}
      exitHref="/dashboard"
      completeLabel={isLastStop ? "Mark Complete & Check" : "Mark Complete & Continue"}
      onFieldChange={handleFieldChange}
      onProceduresChange={handleProceduresChange}
      onFieldBlur={() => void autosave.flush()}
      onStructuredChange={(patch) => {
        setStructured(patch);
        autosave.schedule();
      }}
      onNavigate={handleNavigate}
      onComplete={completion.complete}
    />
  );
};
