import type { SectionKey } from "@/features/ifu-wizard/types";

export type Severity = "BLOCKING" | "ADVISORY";

export interface ComplianceIssue {
  id: string;
  ruleId: string;
  severity: Severity;
  title: string;
  message: string;
  sectionKey: SectionKey;
  fieldKey?: string;
  reference?: string;
  /** Set when an advisory has been dismissed for this document version (FR-CMP-07). */
  dismissal?: { reason: string; dismissedAt: string };
}

export interface LooksGoodItem {
  sectionKey: SectionKey;
  note?: string;
}
