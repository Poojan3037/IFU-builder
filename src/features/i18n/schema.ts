import { z } from "zod";

export const setLocaleSchema = z.object({ locale: z.enum(["en", "hi"]) });
