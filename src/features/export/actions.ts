"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import type { DocumentStatus } from "@/features/ifu-wizard/types";
import { getPreviewData } from "@/features/preview/queries";
import { type ActionResult, fail, fromZodError, ok } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent } from "@/server/services/audit";
import { DocumentNotFoundError } from "@/server/services/documents/get-owned-document";
import { snapshotVersion } from "@/server/services/documents/versioning";
import { loadPictures, PictureUnavailableError } from "@/server/services/pictures/load";
import { collectPictureIds } from "@/server/services/pictures/references";
import { generateIfuPdf } from "@/server/services/pdf/generate";
import { getSession } from "@/server/services/session";
import { exportStorageKey, storage, StorageNotConfiguredError } from "@/server/services/storage";

import { generatePdfSchema } from "./schema";
import type { ExportOptionsRecord, GeneratedExport } from "./types";

const EXPORT_WINDOW_MS = 60_000;
const EXPORTS_PER_WINDOW = 5;

class StaleCheckError extends Error {}

/**
 * FR-EXP-06/08: generates the PDF server-side, stores it, records an ExportRecord, and marks the document
 * COMPLETED on its first non-watermarked export (with an immutable version snapshot, WF-05).
 * Gate: a current compliance run with no blocking issues. The watermark is the user's choice (email verification is deferred).
 */
export const generatePdfAction = async (input: unknown): Promise<ActionResult<GeneratedExport>> => {
  const session = await getSession();
  if (!session) return fail("UNAUTHENTICATED", "Please sign in again.");

  const parsed = generatePdfSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const { documentId, fileName, language, coverPage, symbolGlossary } = parsed.data;
  const userId = session.user.id;

  let storageKey: string | null = null;
  try {
    const { status, source, hasPassingCheck } = await getPreviewData(documentId, userId);
    // Generation is CPU-heavy and each export is stored: cap how often one user can run it.
    const recent = await prisma.exportRecord.count({ where: { createdById: userId, createdAt: { gte: new Date(Date.now() - EXPORT_WINDOW_MS) } } });
    if (recent >= EXPORTS_PER_WINDOW) return fail("RATE_LIMITED", "You've generated several PDFs in a short time. Please wait a minute and try again.");

    if (status !== "COMPLETED" && !hasPassingCheck) {
      return fail("VALIDATION", "Re-run the compliance check and resolve every blocking issue before exporting.");
    }

    const options: ExportOptionsRecord = {
      coverPage,
      symbolGlossary,
      watermark: parsed.data.watermark,
      language,
    };
    const exportId = randomUUID();
    // Only what this document prints: a hidden section's pictures aren't needed.
    const pictures = await loadPictures(collectPictureIds(source.applicable.map((key) => source.content[key])), userId);
    const pdf = await generateIfuPdf(source, { ...options, locale: language }, pictures);
    storageKey = exportStorageKey(documentId, exportId);
    await storage.put(storageKey, pdf.bytes, "application/pdf");

    const key = storageKey;
    const result = await prisma.$transaction(async (tx) => {
      // Ownership and soft-delete re-checked inside the write (closes the check-then-write race).
      const doc = await tx.ifuDocument.findFirst({ where: { id: documentId, ownerId: userId, deletedAt: null }, select: { status: true } });
      if (!doc) throw new DocumentNotFoundError();
      // An edit since the gate check makes the run stale: never export or complete content that wasn't checked.
      if (doc.status !== "COMPLETED") {
        const run = await tx.complianceRun.findFirst({ where: { documentId }, orderBy: { createdAt: "desc" }, select: { isStale: true, blockingCount: true } });
        if (!run || run.isStale || run.blockingCount > 0) throw new StaleCheckError();
      }

      const record = await tx.exportRecord.create({
        data: { id: exportId, documentId, version: source.version, fileName, storageKey: key, options: { ...options }, durationMs: pdf.durationMs, createdById: userId },
        select: { id: true, createdAt: true },
      });

      let nextStatus: DocumentStatus = doc.status;
      if (!options.watermark && doc.status === "READY") {
        // Only a READY document can complete; a concurrent edit that reset it to DRAFT wins.
        const { count } = await tx.ifuDocument.updateMany({ where: { id: documentId, status: "READY" }, data: { status: "COMPLETED", lastStep: "REVIEW" } });
        if (count > 0) {
          nextStatus = "COMPLETED";
          await snapshotVersion(tx, documentId, source);
        }
      }

      await recordAuditEvent(
        { userId, action: "EXPORTED", documentId, meta: { exportId, fileName, version: source.version, durationMs: pdf.durationMs, ...options } },
        tx,
      );
      return { createdAt: record.createdAt, status: nextStatus, completedNow: nextStatus === "COMPLETED" && doc.status !== "COMPLETED" };
    });
    storageKey = null; // Committed: the file is now referenced by its ExportRecord.

    revalidatePath("/dashboard");
    revalidatePath(`/ifu/${documentId}/export`);
    return ok({
      status: result.status,
      completedNow: result.completedNow,
      record: { id: exportId, version: source.version, fileName, createdAt: result.createdAt.toISOString(), durationMs: pdf.durationMs, options },
    });
  } catch (error) {
    // Don't leave an orphaned file behind when the database write fails.
    if (storageKey) await storage.remove(storageKey).catch(() => undefined);
    if (error instanceof DocumentNotFoundError) return fail("NOT_FOUND", "Document not found.");
    if (error instanceof StaleCheckError) return fail("VALIDATION", "The document changed while exporting. Re-run the compliance check, then export again.");
    if (error instanceof PictureUnavailableError) {
      return fail("INTERNAL", "One of the step pictures couldn't be loaded, so the PDF wasn't created. Try again, or replace the picture.");
    }
    if (error instanceof StorageNotConfiguredError) {
      console.error("generatePdfAction: storage not configured");
      return fail("INTERNAL", "PDF storage isn't set up yet. Please contact support.");
    }
    console.error("generatePdfAction failed", { userId, documentId, error });
    return fail("INTERNAL", "Couldn't generate the PDF. Please try again.");
  }
};
