"use server";

import { headers } from "next/headers";

import { type ActionResult, fail, fromZodError, ok } from "@/lib/action-result";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/server/services/session";
import { storage } from "@/server/services/storage";

import { deleteAccountSchema } from "./schema";

const FRESH_SESSION_MS = 10 * 60 * 1000;

/**
 * NFR-PRV-03 (DPDP): permanently deletes the signed-in user and everything they own. The database cascades
 * remove documents, sections, runs, exports, versions, sessions and audit events; stored PDFs are removed first.
 */
export const deleteAccountAction = async (input: unknown): Promise<ActionResult> => {
  const session = await getSession();
  if (!session) return fail("UNAUTHENTICATED", "Please sign in again.");

  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  if (parsed.data.confirmEmail.toLowerCase() !== session.user.email.toLowerCase()) {
    return fail("VALIDATION", "That doesn't match your email address.", { confirmEmail: ["Type your email address exactly"] });
  }
  const userId = session.user.id;
  // Re-authentication for an irreversible action: the session must have been created recently.
  if (Date.now() - new Date(session.session.createdAt).getTime() > FRESH_SESSION_MS) {
    return fail("UNAUTHENTICATED", "For your security, log out and log in again, then delete your account within 10 minutes.");
  }

  try {
    const [exports, pictures] = await Promise.all([
      prisma.exportRecord.findMany({ where: { document: { ownerId: userId } }, select: { storageKey: true } }),
      prisma.stepPicture.findMany({ where: { ownerId: userId }, select: { storageKey: true } }),
    ]);
    const files = [...exports, ...pictures];

    // Sign out first so the session cookie is cleared, then hard-delete (cascades everything).
    await auth.api.signOut({ headers: await headers() }).catch(() => undefined);
    await prisma.user.delete({ where: { id: userId } });

    // Files last, best effort: the database is the source of truth, and once the rows are gone the files are
    // unreachable. Failures are logged with their keys for a cleanup job.
    const results = await Promise.allSettled(files.map((file) => storage.remove(file.storageKey)));
    const orphaned = files.filter((_, index) => results[index].status === "rejected").map((file) => file.storageKey);
    if (orphaned.length > 0) console.error("deleteAccountAction: storage cleanup incomplete", { userId, orphaned });
    console.info(JSON.stringify({ event: "account.deleted", userId, files: files.length }));
    return ok(null);
  } catch (error) {
    console.error("deleteAccountAction failed", { userId, error });
    return fail("INTERNAL", "Couldn't delete your account. Please try again or contact support.");
  }
};
