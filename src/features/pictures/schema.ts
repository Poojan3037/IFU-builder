import { z } from "zod";

import { MAX_UPLOAD_BYTES } from "./constants";

export const pictureIdSchema = z.string().min(1).max(64);

export const uploadPictureSchema = z.object({
  documentId: z.string().min(1).max(64),
  file: z
    .instanceof(File, { message: "Choose a picture to upload." })
    .refine((file) => file.size > 0, "This picture is empty.")
    .refine((file) => file.size <= MAX_UPLOAD_BYTES, "This picture is too large."),
});
