import { z } from "zod";

export const exportOptionsSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(5, "Enter a file name")
    .max(100, "File name must be 100 characters or fewer")
    .regex(/^[A-Za-z0-9._-]+$/, "Use letters, numbers, dots, dashes and underscores only")
    .refine((value) => value.toLowerCase().endsWith(".pdf"), "File name must end in .pdf"),
  language: z.enum(["en", "hi"]),
  coverPage: z.boolean(),
  symbolGlossary: z.boolean(),
  watermark: z.boolean(),
});

export type ExportOptionsInput = z.infer<typeof exportOptionsSchema>;

/** Server Action input: the same option rules, plus the document being exported. */
export const generatePdfSchema = exportOptionsSchema.extend({
  documentId: z.string().min(1).max(64),
});

export type GeneratePdfInput = z.infer<typeof generatePdfSchema>;

/** Stored `ExportRecord.options` (FR-EXP-09); parsed defensively because JSON columns are untyped. */
export const storedExportOptionsSchema = z.object({
  coverPage: z.boolean().catch(false),
  symbolGlossary: z.boolean().catch(false),
  watermark: z.boolean().catch(false),
  language: z.enum(["en", "hi"]).catch("en"),
});

export const exportIdSchema = z.string().min(1).max(64);
