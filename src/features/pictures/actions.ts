"use server";

import { randomUUID } from "node:crypto";
import { after } from "next/server";

import { type ActionResult, fail, fromZodError, ok } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { DocumentNotFoundError, getOwnedDocumentOrThrow, LOCKED_MESSAGE } from "@/server/services/documents/get-owned-document";
import { cleanJpeg } from "@/server/services/pictures/jpeg";
import { cleanUpUnusedPictures } from "@/server/services/pictures/references";
import { getSession } from "@/server/services/session";
import { pictureStorageKey, storage, StorageNotConfiguredError } from "@/server/services/storage";

import { MAX_PICTURE_SIDE } from "./constants";
import { uploadPictureSchema } from "./schema";

const UPLOAD_WINDOW_MS = 60_000;
const UPLOADS_PER_WINDOW = 30;

export interface UploadedPicture {
  id: string;
  width: number;
  height: number;
}

/** Stores a Step Picture privately. It belongs to a document only once a Step that uses it is saved. */
export const uploadPictureAction = async (formData: FormData): Promise<ActionResult<UploadedPicture>> => {
  const session = await getSession();
  if (!session) return fail("UNAUTHENTICATED", "Please sign in again.");

  const parsed = uploadPictureSchema.safeParse({ documentId: formData.get("documentId"), file: formData.get("file") });
  if (!parsed.success) return fromZodError(parsed.error, parsed.error.issues[0].message);
  const { documentId, file } = parsed.data;
  const userId = session.user.id;

  let storageKey: string | null = null;
  try {
    const doc = await getOwnedDocumentOrThrow(documentId, userId, { status: true });
    if (doc.status === "COMPLETED") return fail("LOCKED", LOCKED_MESSAGE);

    const recent = await prisma.stepPicture.count({ where: { ownerId: userId, createdAt: { gte: new Date(Date.now() - UPLOAD_WINDOW_MS) } } });
    if (recent >= UPLOADS_PER_WINDOW) return fail("RATE_LIMITED", "You've added many pictures in a short time. Please wait a minute and try again.");

    // The browser already converted it; the server checks the actual bytes and strips any metadata left.
    const picture = cleanJpeg(new Uint8Array(await file.arrayBuffer()));
    if (!picture || Math.max(picture.width, picture.height) > MAX_PICTURE_SIDE) {
      return fail("VALIDATION", "This picture couldn't be read. Try another JPG or PNG.");
    }

    const id = randomUUID();
    const key = pictureStorageKey(userId, id);
    storageKey = key;
    await storage.put(key, picture.bytes, "image/jpeg");
    const { width, height } = picture;
    await prisma.stepPicture.create({ data: { id, ownerId: userId, storageKey: key, width, height, byteSize: picture.bytes.byteLength }, select: { id: true } });
    storageKey = null; // Committed: the file is now referenced by its row.

    after(() => cleanUpUnusedPictures(userId));
    return ok({ id, width, height });
  } catch (error) {
    // Don't leave an orphaned file behind when the database write fails.
    if (storageKey) await storage.remove(storageKey).catch(() => undefined);
    if (error instanceof DocumentNotFoundError) return fail("NOT_FOUND", "Document not found.");
    if (error instanceof StorageNotConfiguredError) {
      console.error("uploadPictureAction: storage not configured");
      return fail("INTERNAL", "Picture storage isn't set up yet. Please contact support.");
    }
    console.error("uploadPictureAction failed", { userId, documentId, error });
    return fail("INTERNAL", "Couldn't upload the picture. Please try again.");
  }
};
