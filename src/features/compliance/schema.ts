import { z } from "zod";

export const runCheckSchema = z.object({
  documentId: z.string().min(1).max(64),
});

export type RunCheckInput = z.infer<typeof runCheckSchema>;

export const dismissIssueSchema = z.object({
  documentId: z.string().min(1).max(64),
  issueId: z.string().min(1).max(64),
  reason: z.string().trim().max(500, "Keep the reason under 500 characters"),
});

export type DismissIssueInput = z.infer<typeof dismissIssueSchema>;
