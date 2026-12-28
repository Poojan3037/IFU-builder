/** What an author may pick. The browser shrinks and re-encodes it as JPEG before upload. */
export const PICTURE_ACCEPT = ["image/jpeg", "image/png"] as const;
export const MAX_PICKED_BYTES = 5 * 1024 * 1024;

export const MAX_PICTURE_SIDE = 1_600;
/** Below Next.js's 1 MB Server Action limit, and small enough to keep PDFs with many pictures manageable. */
export const MAX_UPLOAD_BYTES = 600 * 1024;
/** Quality is lowered until the encoded picture fits this target. */
export const TARGET_UPLOAD_BYTES = 400 * 1024;
export const JPEG_QUALITIES = [0.85, 0.75, 0.65, 0.5, 0.35] as const;

export const pictureUrl = (pictureId: string) => `/api/pictures/${encodeURIComponent(pictureId)}`;
