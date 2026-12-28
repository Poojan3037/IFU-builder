"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { deleteAccountAction } from "../actions";
import { deleteAccountSchema, type DeleteAccountInput } from "../schema";
import { DeleteAccountDialog } from "./DeleteAccountDialog";

interface DeleteAccountContainerProps {
  email: string;
}

export const DeleteAccountContainer = ({ email }: DeleteAccountContainerProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const form = useForm<DeleteAccountInput>({ resolver: zodResolver(deleteAccountSchema), defaultValues: { confirmEmail: "" } });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await deleteAccountAction(values).catch(() => null);
    if (!result?.success) {
      const fieldError = result?.error.fieldErrors?.confirmEmail?.[0];
      if (fieldError) form.setError("confirmEmail", { message: fieldError });
      else toast.error(result?.error.message ?? "Couldn't reach the server. Check your connection and try again.");
      return;
    }
    toast.success("Your account and data have been deleted.");
    // The session is gone: leave the authenticated area and drop any cached RSC payloads.
    router.replace("/");
    router.refresh();
  });

  return (
    <DeleteAccountDialog
      email={email}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) form.reset();
      }}
      form={form}
      onSubmit={onSubmit}
    />
  );
};
