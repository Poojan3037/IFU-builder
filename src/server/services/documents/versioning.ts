import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { DocumentSource } from "@/features/preview/build-document";

export { bumpMinorVersion } from "@/lib/versions";

/** Immutable snapshot of a document version (WF-05). Re-snapshotting an existing version is a no-op. */
export const snapshotVersion = async (tx: Prisma.TransactionClient, documentId: string, source: DocumentSource) => {
  // JSON round-trip turns dates into ISO strings and drops `undefined`, matching what a JSON column stores.
  const snapshot = JSON.parse(JSON.stringify({ source, snapshotAt: new Date() })) as Prisma.InputJsonObject;
  await tx.documentVersion.upsert({
    where: { documentId_version: { documentId, version: source.version } },
    create: { documentId, version: source.version, snapshot },
    update: {},
  });
};
