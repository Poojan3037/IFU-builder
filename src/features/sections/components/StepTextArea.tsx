"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface StepTextAreaProps {
  id: string;
  label: ReactNode;
  value: string;
  max: number;
  placeholder: string;
  error?: string;
  className?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  /** Optional parts can be removed; the instruction can't. */
  onRemove?: () => void;
  removeLabel?: string;
}

/** Labelled plain-text input with a counter. Over-long text is flagged, never cut. */
export const StepTextArea = ({ id, label, value, max, placeholder, error, className, onChange, onBlur, onRemove, removeLabel }: StepTextAreaProps) => {
  const length = value.trim().length;
  const isOver = length > max;
  const message = error ?? (isOver ? `Shorten this to ${max} characters or fewer` : undefined);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex min-h-6 items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {onRemove && (
          <Button type="button" variant="ghost" size="icon-xs" aria-label={removeLabel} onClick={onRemove}>
            <X aria-hidden />
          </Button>
        )}
      </div>
      <Textarea
        id={id}
        value={value}
        placeholder={placeholder}
        aria-invalid={Boolean(message)}
        aria-describedby={message ? `${id}-count ${id}-error` : `${id}-count`}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className="bg-background"
      />
      <div className="flex items-start justify-between gap-3 text-xs">
        <p id={`${id}-error`} className="font-medium text-destructive">
          {message}
        </p>
        <span id={`${id}-count`} className={cn("shrink-0 tabular-nums text-muted-foreground", isOver && "font-medium text-destructive")}>
          {length} / {max}
        </span>
      </div>
    </div>
  );
};
