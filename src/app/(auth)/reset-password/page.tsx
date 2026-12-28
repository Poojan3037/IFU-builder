import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { AuthNotice } from "@/features/auth/components/AuthNotice";
import { ResetPasswordFormContainer } from "@/features/auth/components/ResetPasswordForm.container";

export const metadata: Metadata = { title: "Set a new password" };

const ResetPasswordPage = async ({ searchParams }: PageProps<"/reset-password">) => {
  // Better Auth redirects here with `?token=` for a valid link, or `?error=INVALID_TOKEN` for a used/expired one.
  const { token, error } = await searchParams;
  const validToken = typeof token === "string" && token.length > 0 && !error ? token : null;

  return (
    <AuthCard title="Set a new password" description="Choose a strong password you haven't used before.">
      {validToken ? (
        <ResetPasswordFormContainer token={validToken} />
      ) : (
        <div className="space-y-4">
          <AuthNotice tone="warning" title="This reset link is invalid or has expired">
            Reset links work once and expire after 1 hour. Request a new one below.
          </AuthNotice>
          <Button asChild className="w-full">
            <Link href="/forgot-password">Request a new link</Link>
          </Button>
        </div>
      )}
    </AuthCard>
  );
};

export default ResetPasswordPage;
