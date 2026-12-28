import type { NextRequest } from "next/server";

import { exportIdSchema } from "@/features/export/schema";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/server/services/session";
import { storage, StorageObjectNotFoundError } from "@/server/services/storage";

const notFound = () => new Response("Not found", { status: 404 });

/**
 * FR-EXP-07 / NFR-SEC-04: streams an export through an ownership check. The stored file is private; the
 * short-lived signed storage URL is only ever used server-side. Foreign exports are indistinguishable from
 * missing ones (FR-SEC-01).
 */
export const GET = async (_request: NextRequest, ctx: RouteContext<"/api/exports/[exportId]/download">) => {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });

  const parsed = exportIdSchema.safeParse((await ctx.params).exportId);
  if (!parsed.success) return notFound();

  const record = await prisma.exportRecord.findFirst({
    where: { id: parsed.data, document: { ownerId: session.user.id, deletedAt: null } },
    select: { fileName: true, storageKey: true },
  });
  if (!record) return notFound();

  try {
    const body = await storage.get(record.storageKey);
    return new Response(body, {
      headers: {
        "Content-Type": "application/pdf",
        // Restricted to [A-Za-z0-9._-] at creation; re-sanitised here as defence in depth.
        "Content-Disposition": `attachment; filename="${record.fileName.replace(/[^\w.-]/g, "_")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof StorageObjectNotFoundError) return notFound();
    console.error("export download failed", { userId: session.user.id, error });
    return new Response("Download unavailable", { status: 502 });
  }
};
