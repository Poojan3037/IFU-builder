"use server";

import { cookies } from "next/headers";

import { type ActionResult, fromZodError, ok } from "@/lib/action-result";
import { LOCALE_COOKIE } from "@/lib/i18n";

import { setLocaleSchema } from "./schema";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Stores the UI language preference (12.2). Not personal data and not security-relevant, so no session needed. */
export const setLocaleAction = async (input: unknown): Promise<ActionResult> => {
  const parsed = setLocaleSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  (await cookies()).set(LOCALE_COOKIE, parsed.data.locale, {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return ok(null);
};
