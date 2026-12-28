"use client";

import { Loader2, Trash2 } from "lucide-react";
import type { FormEventHandler } from "react";
import type { UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { DeleteAccountInput } from "../schema";

interface DeleteAccountDialogProps {
  email: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: UseFormReturn<DeleteAccountInput>;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

export const DeleteAccountDialog = ({ email, open, onOpenChange, form, onSubmit }: DeleteAccountDialogProps) => {
  const { errors, isSubmitting } = form.formState;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          <Trash2 aria-hidden /> Delete account
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Delete your account permanently?</DialogTitle>
            <DialogDescription>
              This deletes your profile, every IFU document, all versions, compliance results, pictures and exported PDFs. It can&apos;t be
              undone. Download your data first if you need a copy.
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={!!errors.confirmEmail}>
            <FieldLabel htmlFor="confirm-email">
              Type <span className="font-mono">{email}</span> to confirm
            </FieldLabel>
            <Input
              id="confirm-email"
              type="email"
              autoComplete="off"
              aria-invalid={!!errors.confirmEmail}
              aria-describedby="confirm-email-help"
              {...form.register("confirmEmail")}
            />
            {errors.confirmEmail ? (
              <FieldError>{errors.confirmEmail.message}</FieldError>
            ) : (
              <FieldDescription id="confirm-email-help">You&apos;ll be signed out straight away.</FieldDescription>
            )}
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={isSubmitting}>
              {isSubmitting && <Loader2 aria-hidden className="animate-spin" />} Delete everything
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
