import "server-only";

import { SECTION_CATALOGUE, SECTION_ORDER } from "@/features/sections/catalogue";
import { isProcedureField } from "@/features/sections/types";
import { prisma } from "@/lib/prisma";

import { storage } from "../storage";

/** Leaves time for uploads that aren't saved yet and for other open tabs. */
const GRACE_MS = 24 * 60 * 60 * 1000;
const CLEANUP_BATCH = 50;

const PROCEDURE_SECTIONS = SECTION_ORDER.filter((key) => SECTION_CATALOGUE[key].fields.some(isProcedureField));

/** Finds `picture: { id }` anywhere in section or version JSON. */
export const collectPictureIds = (value: unknown, found = new Set<string>()): Set<string> => {
  if (Array.isArray(value)) value.forEach((item) => collectPictureIds(item, found));
  else if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      if (key === "picture" && typeof child === "object" && child !== null && "id" in child && typeof child.id === "string") found.add(child.id);
      else collectPictureIds(child, found);
    }
  }
  return found;
};

/**
 * Removes a user's pictures that no document (soft-deleted ones included, as they can be restored) and no version
 * snapshot uses. Best effort: failures are logged and never affect the caller.
 */
export const cleanUpUnusedPictures = async (ownerId: string): Promise<void> => {
  try {
    const candidates = await prisma.stepPicture.findMany({
      where: { ownerId, createdAt: { lt: new Date(Date.now() - GRACE_MS) } },
      select: { id: true, storageKey: true },
    });
    if (candidates.length === 0) return;

    const [sections, versions] = await Promise.all([
      prisma.ifuSection.findMany({ where: { document: { ownerId }, key: { in: PROCEDURE_SECTIONS } }, select: { fields: true } }),
      prisma.documentVersion.findMany({ where: { document: { ownerId } }, select: { snapshot: true } }),
    ]);
    const used = collectPictureIds([sections, versions]);
    const unused = candidates.filter((picture) => !used.has(picture.id)).slice(0, CLEANUP_BATCH);
    if (unused.length === 0) return;

    // Rows first: once they're gone nothing can refer to the files.
    await prisma.stepPicture.deleteMany({ where: { ownerId, id: { in: unused.map((picture) => picture.id) } } });
    const results = await Promise.allSettled(unused.map((picture) => storage.remove(picture.storageKey)));
    const orphaned = unused.filter((_, index) => results[index].status === "rejected").map((picture) => picture.storageKey);
    if (orphaned.length > 0) console.error("cleanUpUnusedPictures: storage cleanup incomplete", { ownerId, orphaned });
  } catch (error) {
    console.error("cleanUpUnusedPictures failed", { ownerId, error });
  }
};
