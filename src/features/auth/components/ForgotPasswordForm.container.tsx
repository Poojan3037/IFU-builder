"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { requestPasswordResetAction } from "../actions";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../schema";
import { ForgotPasswordFormPresentation } from "./ForgotPasswordForm.presentation";

export const ForgotPasswordFormContainer = () => {
  const [isSent, setIsSent] = useState(false);
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  // FR-AUTH-06: always the same response, whether or not the account exists.
  const onSubmit = form.handleSubmit(async (values) => {
    const result = await requestPasswordResetAction(values).catch(() => null);
    if (!result) {
      toast.error("Couldn't reach the server. Check your connection and try again.");
      return;
    }
    setIsSent(true);
  });

  return (
    <ForgotPasswordFormPresentation
      form={form}
      onSubmit={onSubmit}
      isSent={isSent}
      onReset={() => {
        setIsSent(false);
        form.reset();
      }}
    />
  );
};
