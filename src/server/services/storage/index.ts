import "server-only";

import { cloudinaryStorage } from "./cloudinary";
import type { StorageAdapter } from "./types";

/** The single storage instance the app uses. Swap the adapter here to change providers. */
export const storage: StorageAdapter = cloudinaryStorage;

export const exportStorageKey = (documentId: string, exportId: string) => `exports/${documentId}/${exportId}.pdf`;

export const pictureStorageKey = (ownerId: string, pictureId: string) => `pictures/${ownerId}/${pictureId}.jpg`;

export { StorageNotConfiguredError, StorageObjectNotFoundError } from "./types";
