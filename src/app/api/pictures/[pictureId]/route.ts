import type { NextRequest } from "next/server";

import { pictureIdSchema } from "@/features/pictures/schema";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/server/services/session";
import { storage, StorageObjectNotFoundError } from "@/server/services/storage";

const notFound = () => new Response("Not found", { status: 404 });

/** Streams a private Step Picture to its owner. Foreign pictures are indistinguishable from missing ones (FR-SEC-01). */
export const GET = async (_request: NextRequest, ctx: RouteContext<"/api/pictures/[pictureId]">) => {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });

  const parsed = pictureIdSchema.safeParse((await ctx.params).pictureId);
  if (!parsed.success) return notFound();

  try {
    const picture = await prisma.stepPicture.findFirst({ where: { id: parsed.data, ownerId: session.user.id }, select: { storageKey: true } });
    if (!picture) return notFound();
    return new Response(await storage.get(picture.storageKey), {
      headers: {
        "Content-Type": "image/jpeg",
        // Stored pictures never change, so the owner's own browser may keep them briefly.
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof StorageObjectNotFoundError) return notFound();
    console.error("picture download failed", { userId: session.user.id, error });
    return new Response("Picture unavailable", { status: 502 });
  }
};
