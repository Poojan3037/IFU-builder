"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { resetPasswordAction } from "../actions";
import { resetPasswordSchema, type ResetPasswordInput } from "../schema";
import { ResetPasswordFormPresentation } from "./ResetPasswordForm.presentation";

interface ResetPasswordFormContainerProps {
  /** Single-use token from the emailed link (FR-AUTH-06). */
  token: string;
}

export const ResetPasswordFormContainer = ({ token }: ResetPasswordFormContainerProps) => {
  const router = useRouter();
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await resetPasswordAction({ ...values, token }).catch(() => null);
    if (!result?.success) {
      toast.error(result?.error.message ?? "Couldn't reach the server. Check your connection and try again.");
      return;
    }
    toast.success("Password updated. Log in with your new password.");
    router.push("/login");
  });

  return <ResetPasswordFormPresentation form={form} onSubmit={onSubmit} />;
};
