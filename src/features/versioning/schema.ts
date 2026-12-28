import { z } from "zod";

/** WF-05: the bumped version is suggested (v1.0 → v1.1) but the user may override it. */
export const newVersionSchema = z.object({
  id: z.string().min(1).max(64),
  version: z.string().trim().regex(/^v\d+\.\d+$/, "Use the format v1.1").optional(),
});
