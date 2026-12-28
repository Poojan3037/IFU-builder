"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { bumpMinorVersion } from "@/lib/versions";

interface NewVersionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deviceName: string;
  currentVersion: string;
  onConfirm: (version: string) => void;
}

const VERSION_PATTERN = /^v\d+\.\d+$/;

/** WF-05: confirms a new version; the bumped minor version is suggested but editable. */
export const NewVersionDialog = ({ open, onOpenChange, deviceName, currentVersion, onConfirm }: NewVersionDialogProps) => {
  const [version, setVersion] = useState(() => bumpMinorVersion(currentVersion));
  const invalid = !VERSION_PATTERN.test(version.trim());

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Start a new version?</AlertDialogTitle>
          <AlertDialogDescription>
            {currentVersion} of &ldquo;{deviceName || "Untitled device"}&rdquo; stays exactly as exported. The new version opens as a
            draft and needs a fresh compliance check before export.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Field data-invalid={invalid}>
          <FieldLabel htmlFor="new-version">New version</FieldLabel>
          <Input id="new-version" value={version} onChange={(event) => setVersion(event.target.value)} aria-invalid={invalid} className="font-mono" />
          {invalid ? <FieldError>Use the format v1.1</FieldError> : <FieldDescription>Format vMAJOR.MINOR, e.g. v1.1 or v2.0.</FieldDescription>}
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={invalid} onClick={() => onConfirm(version.trim())}>
            Start {invalid ? "new version" : version.trim()}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
