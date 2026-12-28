import "server-only";

import { prisma } from "@/lib/prisma";
import { getOwnedDocumentOrThrow } from "@/server/services/documents/get-owned-document";

import { EXPORT_HISTORY_LIMIT } from "./constants";
import { storedExportOptionsSchema } from "./schema";
import type { ExportRecord } from "./types";

/** Last 10 exports of a document the user owns (FR-EXP-09). */
export const getExportHistory = async (documentId: string, userId: string): Promise<ExportRecord[]> => {
  await getOwnedDocumentOrThrow(documentId, userId, { id: true });
  const rows = await prisma.exportRecord.findMany({
    where: { documentId },
    orderBy: { createdAt: "desc" },
    take: EXPORT_HISTORY_LIMIT,
    select: { id: true, version: true, fileName: true, createdAt: true, durationMs: true, options: true },
  });
  return rows.map((row) => ({
    id: row.id,
    version: row.version,
    fileName: row.fileName,
    createdAt: row.createdAt.toISOString(),
    durationMs: row.durationMs,
    options: storedExportOptionsSchema.parse(row.options ?? {}),
  }));
};
