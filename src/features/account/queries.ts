import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * NFR-PRV-04 (DPDP data export): everything the app stores about a user, as plain JSON.
 * Credentials, session tokens and storage keys are deliberately left out.
 */
export const buildAccountExport = async (userId: string) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, name: true, email: true, emailVerified: true, companyName: true, createdAt: true, updatedAt: true },
  });
  const [accounts, documents, pictures, auditEvents] = await Promise.all([
    prisma.account.findMany({ where: { userId }, select: { providerId: true, createdAt: true } }),
    prisma.ifuDocument.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: "asc" },
      include: {
        sections: { select: { key: true, fields: true, isComplete: true, updatedAt: true } },
        complianceRuns: {
          select: { createdAt: true, version: true, isStale: true, blockingCount: true, advisoryCount: true, issues: { omit: { id: true, runId: true } } },
        },
        exports: { select: { id: true, version: true, fileName: true, options: true, durationMs: true, createdAt: true } },
        versions: { select: { version: true, snapshot: true, createdAt: true } },
      },
    }),
    prisma.stepPicture.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: "asc" },
      select: { id: true, width: true, height: true, byteSize: true, createdAt: true },
    }),
    prisma.auditEvent.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { documentId: true, action: true, meta: true, createdAt: true } }),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    note: "Personal data export from Smart IFU Builder (DPDP Act, 2023). Exported PDF files can be re-downloaded from each document's export history, and pictures from /api/pictures/{id} while signed in.",
    user,
    signInMethods: accounts,
    documents,
    pictures,
    auditEvents,
  };
};
