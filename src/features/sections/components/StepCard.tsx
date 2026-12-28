"use client";

import { ArrowDown, ArrowUp, CircleAlert, CircleCheck, Plus, TriangleAlert, type LucideIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { type ProcedureErrors, procedureErrorKey } from "../procedure-schema";
import { isStepEmpty, PROCEDURE_LIMITS, type ProcedureStep, type StepExtraKey, type StepPicture, type StepTextKey } from "../procedures";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { moveButtonId } from "./ProcedureField.hooks";
import { StepPictureContainer } from "./StepPicture.container";
import { StepTextArea } from "./StepTextArea";

interface StepExtra {
  key: StepExtraKey;
  label: string;
  hint: string;
  placeholder: string;
  icon: LucideIcon;
}

/** Alerts are read before the action and the Expected Result after it, so they are laid out in that order. */
const ALERTS: StepExtra[] = [
  { key: "warning", label: "Warning", hint: "could injure a person", placeholder: "Keep fingers clear of the needle.", icon: TriangleAlert },
  { key: "caution", label: "Caution", hint: "could damage the device or result", placeholder: "Do not overtighten.", icon: CircleAlert },
];
const RESULT: StepExtra = {
  key: "expectedResult",
  label: "Expected result",
  hint: "what the user should see",
  placeholder: "The green light turns on.",
  icon: CircleCheck,
};

interface StepCardProps {
  step: ProcedureStep;
  number: number;
  total: number;
  inputId: string;
  placeholder: string;
  errors: ProcedureErrors;
  onChange: (key: StepTextKey, value: string) => void;
  onPictureChange: (picture: StepPicture | null) => void;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
  onBlur: () => void;
}

export const StepCard = ({ step, number, total, inputId, placeholder, errors, onChange, onPictureChange, onMove, onDelete, onBlur }: StepCardProps) => {
  const [opened, setOpened] = useState<StepExtraKey[]>([]);
  const isShown = (key: StepExtraKey) => step[key] !== "" || opened.includes(key);
  const extraId = (key: StepExtraKey) => `step-${step.id}-${key}`;

  const open = (key: StepExtraKey) => {
    setOpened((prev) => [...prev, key]);
    requestAnimationFrame(() => document.getElementById(extraId(key))?.focus());
  };
  const remove = (key: StepExtraKey) => {
    setOpened((prev) => prev.filter((item) => item !== key));
    if (step[key] !== "") onChange(key, "");
    document.getElementById(inputId)?.focus();
  };

  const renderExtra = ({ key, label, hint, placeholder: extraPlaceholder, icon: Icon }: StepExtra) =>
    isShown(key) && (
      <StepTextArea
        key={key}
        id={extraId(key)}
        label={
          <>
            <Icon aria-hidden className="size-4" /> {label} <span className="font-normal text-muted-foreground">({hint})</span>
          </>
        }
        value={step[key]}
        max={PROCEDURE_LIMITS.extra}
        placeholder={extraPlaceholder}
        error={errors[procedureErrorKey(step.id, key)]}
        className="rounded-lg border bg-muted/30 p-3"
        onChange={(value) => onChange(key, value)}
        onBlur={onBlur}
        onRemove={() => remove(key)}
        removeLabel={`Remove ${label.toLowerCase()} from step ${number}`}
      />
    );

  const available = [...ALERTS, RESULT].filter((extra) => !isShown(extra.key));

  return (
    <li className="flex gap-3 rounded-xl border bg-background p-3 shadow-xs sm:p-4">
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold tabular-nums text-primary-foreground">
        {number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-center justify-end gap-0.5">
          <Button
            id={moveButtonId(step.id, -1)}
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={number === 1}
            aria-label={`Move step ${number} up`}
            onClick={() => onMove(-1)}
          >
            <ArrowUp aria-hidden />
          </Button>
          <Button
            id={moveButtonId(step.id, 1)}
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={number === total}
            aria-label={`Move step ${number} down`}
            onClick={() => onMove(1)}
          >
            <ArrowDown aria-hidden />
          </Button>
          <ConfirmDeleteButton
            label={`Delete step ${number}`}
            title={`Delete step ${number}?`}
            description="Its instruction, alerts, picture and expected result will be removed."
            needsConfirmation={!isStepEmpty(step)}
            onDelete={onDelete}
          />
        </div>

        {ALERTS.map(renderExtra)}
        <StepTextArea
          id={inputId}
          label={`Step ${number}: what the user does`}
          value={step.instruction}
          max={PROCEDURE_LIMITS.instruction}
          placeholder={placeholder}
          error={errors[procedureErrorKey(step.id, "instruction")]}
          onChange={(value) => onChange("instruction", value)}
          onBlur={onBlur}
        />
        {renderExtra(RESULT)}
        <StepPictureContainer
          stepId={step.id}
          stepNumber={number}
          picture={step.picture}
          error={errors[procedureErrorKey(step.id, "picture")]}
          onChange={onPictureChange}
          onBlur={onBlur}
        />

        {available.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {available.map(({ key, label }) => (
              <Button key={key} type="button" variant="outline" size="xs" aria-label={`Add ${label.toLowerCase()} to step ${number}`} onClick={() => open(key)}>
                <Plus aria-hidden /> {label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </li>
  );
};
