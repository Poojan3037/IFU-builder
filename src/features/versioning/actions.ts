"use server";

import { revalidatePath } from "next/cache";

import { getPreviewData } from "@/features/preview/queries";
import { type ActionResult, fail, fromZodError, ok } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent } from "@/server/services/audit";
import { DocumentNotFoundError } from "@/server/services/documents/get-owned-document";
import { bumpMinorVersion, snapshotVersion } from "@/server/services/documents/versioning";
import { getSession } from "@/server/services/session";

import { newVersionSchema } from "./schema";

/**
 * 9.1 / WF-05: editing a COMPLETED document starts a new version. The exported version is kept as an immutable
 * snapshot; the document becomes a DRAFT at the next minor version (or the version the user chose).
 */
export const newVersionAction = async (input: unknown): Promise<ActionResult<{ version: string }>> => {
  const session = await getSession();
  if (!session) return fail("UNAUTHENTICATED", "Please sign in again.");

  const parsed = newVersionSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const userId = session.user.id;

  let version: string;
  try {
    const { status, source } = await getPreviewData(parsed.data.id, userId);
    if (status !== "COMPLETED") return fail("VALIDATION", "Only completed documents need a new version. You can edit this one directly.");

    version = parsed.data.version ?? bumpMinorVersion(source.version);
    const target = version;
    const taken = await prisma.documentVersion.findFirst({ where: { documentId: parsed.data.id, version: target }, select: { id: true } });
    if (taken || target === source.version) {
      return fail("VALIDATION", `${target} already exists for this document. Choose a different version.`, { version: ["Version already used"] });
    }

    await prisma.$transaction(async (tx) => {
      // The exported version's snapshot normally exists already; upsert guarantees it before anything changes.
      await snapshotVersion(tx, parsed.data.id, source);
      const { count } = await tx.ifuDocument.updateMany({
        where: { id: parsed.data.id, ownerId: userId, deletedAt: null, status: "COMPLETED" },
        data: { version: target, status: "DRAFT", issueDate: new Date(), lastStep: "SECTIONS" },
      });
      if (count === 0) throw new DocumentNotFoundError();
      await tx.complianceRun.updateMany({ where: { documentId: parsed.data.id, isStale: false }, data: { isStale: true } });
      await recordAuditEvent(
        { userId, action: "UPDATED", documentId: parsed.data.id, meta: { event: "NEW_VERSION", from: source.version, to: target } },
        tx,
      );
    });
  } catch (error) {
    if (error instanceof DocumentNotFoundError) return fail("NOT_FOUND", "Document not found.");
    console.error("newVersionAction failed", { userId, documentId: parsed.data.id, error });
    return fail("INTERNAL", "Couldn't start a new version. Please try again.");
  }
  revalidatePath("/dashboard");
  return ok({ version });
};
