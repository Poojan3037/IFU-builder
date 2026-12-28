"use client";

import { ListPlus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { type ProcedureErrors, procedureErrorKey } from "../procedure-schema";
import { hasProcedureContent, type Procedure, PROCEDURE_LIMITS, type ProcedureUpdate } from "../procedures";
import type { ProcedureFieldDef } from "../types";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { instructionId, useProcedureEditor } from "./ProcedureField.hooks";
import { StepCard } from "./StepCard";

interface ProcedureFieldProps {
  field: ProcedureFieldDef;
  /** Always at least one Procedure with one Step (see `withEditableDefaults`). */
  procedures: Procedure[];
  errors: ProcedureErrors;
  /** A field-level message returned by the server. */
  fieldError?: string;
  onChange: (update: ProcedureUpdate) => void;
  onBlur: () => void;
}

const ErrorText = ({ id, message }: { id?: string; message?: string }) =>
  message ? (
    <p id={id} role="alert" className="text-xs font-medium text-destructive">
      {message}
    </p>
  ) : null;

export const ProcedureField = ({ field, procedures, errors, fieldError, onChange, onBlur }: ProcedureFieldProps) => {
  const editor = useProcedureEditor({ fieldKey: field.key, procedures, onChange });
  const hasSeveral = procedures.length > 1;

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2 text-sm font-medium">{field.label}</legend>
      <ErrorText message={errors[field.key] ?? fieldError} />

      {procedures.map((procedure, procedureIndex) => {
        const nameId = `procedure-${procedure.id}`;
        const nameError = errors[procedureErrorKey(procedure.id, "name")];
        const displayName = procedure.name.trim() || `Procedure ${procedureIndex + 1}`;
        return (
          <div key={procedure.id} className={cn("flex flex-col gap-3", hasSeveral && "rounded-2xl border bg-muted/20 p-3 sm:p-4")}>
            {(hasSeveral || procedure.name !== "") && (
              <div className="flex items-end gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Label htmlFor={nameId}>Procedure {procedureIndex + 1} name</Label>
                  <Input
                    id={nameId}
                    value={procedure.name}
                    placeholder="e.g. Start up"
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? `${nameId}-error` : undefined}
                    onChange={(event) => editor.renameProcedure(procedure.id, event.target.value)}
                    onBlur={onBlur}
                    className="h-9 bg-background"
                  />
                </div>
                {hasSeveral && (
                  <ConfirmDeleteButton
                    label={`Delete ${displayName}`}
                    title={`Delete “${displayName}”?`}
                    description="The procedure and all of its steps will be removed."
                    needsConfirmation={hasProcedureContent([procedure])}
                    onDelete={() => editor.deleteProcedure(procedure.id)}
                  />
                )}
              </div>
            )}
            <ErrorText id={`${nameId}-error`} message={nameError} />

            <ol aria-label={hasSeveral ? displayName : field.label} className="flex flex-col gap-3">
              {procedure.steps.map((step, stepIndex) => (
                <StepCard
                  key={step.id}
                  step={step}
                  number={stepIndex + 1}
                  total={procedure.steps.length}
                  inputId={instructionId(field.key, procedures, step.id)}
                  placeholder={field.placeholder}
                  errors={errors}
                  onChange={(key, value) => editor.changeStep(procedure.id, step.id, key, value)}
                  onPictureChange={(picture) => editor.changePicture(procedure.id, step.id, picture)}
                  onMove={(direction) => editor.moveStep(procedure.id, step.id, direction)}
                  onDelete={() => editor.deleteStep(procedure.id, step.id)}
                  onBlur={onBlur}
                />
              ))}
            </ol>
            <ErrorText message={errors[procedureErrorKey(procedure.id, "steps")]} />

            <Button
              type="button"
              variant="outline"
              className="self-start"
              disabled={procedure.steps.length >= PROCEDURE_LIMITS.steps}
              onClick={() => editor.addStep(procedure.id)}
            >
              <Plus aria-hidden /> Add step{hasSeveral && <span className="sr-only"> to {displayName}</span>}
            </Button>
          </div>
        );
      })}

      {field.multiple && (
        <Button
          type="button"
          variant="ghost"
          className="self-start"
          disabled={procedures.length >= PROCEDURE_LIMITS.procedures}
          onClick={editor.addProcedure}
        >
          <ListPlus aria-hidden /> Add another procedure
        </Button>
      )}
      <p aria-live="polite" className="sr-only">
        {editor.announcement}
      </p>
    </fieldset>
  );
};
