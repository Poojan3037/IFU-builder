"use client";

import { useState } from "react";

import { createStep, type Procedure, type ProcedureStep, type ProcedureUpdate, type StepPicture, type StepTextKey } from "../procedures";

/** The first Step uses the field's own id, so compliance deep links land on it. */
export const instructionId = (fieldKey: string, procedures: Procedure[], stepId: string) =>
  procedures[0]?.steps[0]?.id === stepId ? `field-${fieldKey}` : `step-${stepId}`;

export const moveButtonId = (stepId: string, direction: -1 | 1) => `move-${direction === -1 ? "up" : "down"}-${stepId}`;

const newStep = () => createStep(crypto.randomUUID());

/** Waits for React to commit the change before moving focus. */
const focusSoon = (...ids: string[]) =>
  requestAnimationFrame(() => {
    const targets = ids.map((id) => document.getElementById(id));
    targets.find((element) => element !== null && !element.matches(":disabled"))?.focus();
  });

interface UseProcedureEditorOptions {
  fieldKey: string;
  procedures: Procedure[];
  onChange: (update: ProcedureUpdate) => void;
}

/** Add, edit, reorder and delete, keeping keyboard focus where the author is working. */
export const useProcedureEditor = ({ fieldKey, procedures, onChange }: UseProcedureEditorOptions) => {
  const [announcement, setAnnouncement] = useState("");

  /** Returns the expected result, for deciding where focus goes. */
  const apply = (update: ProcedureUpdate) => {
    onChange(update);
    return update(procedures);
  };
  const updateSteps = (procedureId: string, update: (steps: ProcedureStep[]) => ProcedureStep[]) =>
    apply((current) => current.map((procedure) => (procedure.id === procedureId ? { ...procedure, steps: update(procedure.steps) } : procedure)));
  const updateStep = (procedureId: string, stepId: string, update: (step: ProcedureStep) => ProcedureStep) =>
    updateSteps(procedureId, (steps) => steps.map((step) => (step.id === stepId ? update(step) : step)));
  const stepsOf = (procedureId: string) => procedures.find((procedure) => procedure.id === procedureId)?.steps ?? [];

  const addStep = (procedureId: string) => {
    const step = newStep();
    const next = updateSteps(procedureId, (steps) => [...steps, step]);
    focusSoon(instructionId(fieldKey, next, step.id));
  };

  const changeStep = (procedureId: string, stepId: string, key: StepTextKey, value: string) =>
    updateStep(procedureId, stepId, (step) => ({ ...step, [key]: value }));

  const changePicture = (procedureId: string, stepId: string, picture: StepPicture | null) =>
    updateStep(procedureId, stepId, (step) => ({ ...step, picture }));

  const moveStep = (procedureId: string, stepId: string, direction: -1 | 1) => {
    const next = updateSteps(procedureId, (steps) => {
      const from = steps.findIndex((step) => step.id === stepId);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= steps.length) return steps;
      const reordered = [...steps];
      [reordered[from], reordered[to]] = [reordered[to], reordered[from]];
      return reordered;
    });
    const steps = next.find((procedure) => procedure.id === procedureId)?.steps ?? [];
    setAnnouncement(`Step moved to position ${steps.findIndex((step) => step.id === stepId) + 1} of ${steps.length}`);
    // At either end the button just used is disabled, so focus falls to its opposite.
    focusSoon(moveButtonId(stepId, direction), moveButtonId(stepId, direction === 1 ? -1 : 1));
  };

  const deleteStep = (procedureId: string, stepId: string) => {
    const index = stepsOf(procedureId).findIndex((step) => step.id === stepId);
    // A Procedure always keeps one Step to type into.
    const blank = newStep();
    const next = updateSteps(procedureId, (steps) => {
      const remaining = steps.filter((step) => step.id !== stepId);
      return remaining.length > 0 ? remaining : [blank];
    });
    const steps = next.find((procedure) => procedure.id === procedureId)?.steps ?? [];
    setAnnouncement(`Step ${index + 1} deleted`);
    const neighbour = steps[Math.min(index, steps.length - 1)];
    if (neighbour) focusSoon(instructionId(fieldKey, next, neighbour.id));
  };

  const addProcedure = () => {
    const procedure: Procedure = { id: crypto.randomUUID(), name: "", steps: [newStep()] };
    onChange((current) => [...current, procedure]);
    focusSoon(`procedure-${procedure.id}`);
  };

  const renameProcedure = (procedureId: string, name: string) =>
    onChange((current) => current.map((procedure) => (procedure.id === procedureId ? { ...procedure, name } : procedure)));

  const deleteProcedure = (procedureId: string) => {
    onChange((current) => current.filter((procedure) => procedure.id !== procedureId));
    setAnnouncement("Procedure deleted");
    focusSoon(`field-${fieldKey}`);
  };

  return { announcement, addStep, changeStep, changePicture, moveStep, deleteStep, addProcedure, renameProcedure, deleteProcedure };
};
