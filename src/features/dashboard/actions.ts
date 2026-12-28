"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { type ActionResult, fail, fromZodError, ok } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent } from "@/server/services/audit";
import { DocumentNotFoundError, getOwnedDocumentOrThrow } from "@/server/services/documents/get-owned-document";
import { COPYABLE_SELECT, copyName } from "@/server/services/documents/copy";
import { getSession } from "@/server/services/session";

import { deleteDocumentSchema, duplicateDocumentSchema } from "./schema";

/** FR-DASH-01: create an empty DRAFT and open Step 1. */
export const createDocumentAction = async (): Promise<ActionResult> => {
  const session = await getSession();
  if (!session) return fail("UNAUTHENTICATED", "Please sign in again.");

  let id: string;
  try {
    id = await prisma.$transaction(async (tx) => {
      const doc = await tx.ifuDocument.create({ data: { ownerId: session.user.id }, select: { id: true } });
      await recordAuditEvent({ userId: session.user.id, action: "CREATED", documentId: doc.id }, tx);
      return doc.id;
    });
  } catch {
    return fail("INTERNAL", "Couldn't create the document. Please try again.");
  }
  redirect(`/ifu/${id}/basic-info`);
};

/** FR-DASH-07: soft delete (`deletedAt`), restorable by support for 30 days. */
export const deleteDocumentAction = async (input: unknown): Promise<ActionResult> => {
  const session = await getSession();
  if (!session) return fail("UNAUTHENTICATED", "Please sign in again.");

  const parsed = deleteDocumentSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    const doc = await getOwnedDocumentOrThrow(parsed.data.id, session.user.id, { id: true, deviceName: true });
    await prisma.$transaction(async (tx) => {
      await tx.ifuDocument.update({ where: { id: doc.id }, data: { deletedAt: new Date() } });
      await recordAuditEvent(
        { userId: session.user.id, action: "DELETED", documentId: doc.id, meta: { deviceName: doc.deviceName } },
        tx,
      );
    });
  } catch (error) {
    if (error instanceof DocumentNotFoundError) return fail("NOT_FOUND", "Document not found.");
    return fail("INTERNAL", "Couldn't delete the document. Please try again.");
  }

  revalidatePath("/dashboard");
  return ok(null);
};

/** 9.2: copies a document's Step 1/2 answers and section content into a fresh v1.0 DRAFT, then opens it. */
export const duplicateDocumentAction = async (input: unknown): Promise<ActionResult> => {
  const session = await getSession();
  if (!session) return fail("UNAUTHENTICATED", "Please sign in again.");

  const parsed = duplicateDocumentSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  let id: string;
  try {
    const source = await getOwnedDocumentOrThrow(parsed.data.id, session.user.id, { id: true, lastStep: true, ...COPYABLE_SELECT });
    const sections = await prisma.ifuSection.findMany({ where: { documentId: source.id }, select: { key: true, fields: true, isComplete: true } });
    const { id: sourceId, lastStep, ...values } = source;

    id = await prisma.$transaction(async (tx) => {
      const copy = await tx.ifuDocument.create({
        data: {
          ...values,
          ownerId: session.user.id,
          deviceName: copyName(values.deviceName),
          // A copy is a new document: it starts at v1.0 and must pass its own compliance check.
          lastStep: lastStep === "REVIEW" ? "SECTIONS" : lastStep,
          sections: {
            create: sections.map((section) => ({ key: section.key, fields: section.fields ?? {}, isComplete: section.isComplete })),
          },
        },
        select: { id: true },
      });
      await recordAuditEvent({ userId: session.user.id, action: "CREATED", documentId: copy.id, meta: { duplicatedFrom: sourceId } }, tx);
      return copy.id;
    });
  } catch (error) {
    if (error instanceof DocumentNotFoundError) return fail("NOT_FOUND", "Document not found.");
    console.error("duplicateDocumentAction failed", { userId: session.user.id, error });
    return fail("INTERNAL", "Couldn't duplicate the document. Please try again.");
  }
  revalidatePath("/dashboard");
  redirect(`/ifu/${id}/basic-info`);
};
