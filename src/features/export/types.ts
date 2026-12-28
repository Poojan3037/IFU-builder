import type { DocumentStatus } from "@/features/ifu-wizard/types";
import type { DocumentLocale } from "@/features/preview/document-strings/types";

export interface ExportToggles {
  coverPage: boolean;
  symbolGlossary: boolean;
  watermark: boolean;
}

export interface ExportOptionsRecord extends ExportToggles {
  language: DocumentLocale;
}

export interface ExportRecord {
  id: string;
  version: string;
  fileName: string;
  createdAt: string; // ISO
  durationMs: number;
  options: ExportOptionsRecord;
}

export interface GeneratedExport {
  record: ExportRecord;
  status: DocumentStatus;
  /** True when this export moved the document to COMPLETED (FR-EXP-08). */
  completedNow: boolean;
}

export type GenerationState =
  | { status: "idle" }
  | { status: "generating"; stepIndex: number; progress: number }
  | { status: "ready"; exportId: string; fileName: string; durationMs: number };

export interface DeviceSymbol {
  id: string;
  label: string;
  /** Short glyph text drawn inside the symbol frame in the mini thumbnail. */
  glyph: string;
}
