import type { SectionKey } from "@/features/ifu-wizard/types";
import type { ProcedureStep } from "@/features/sections/procedures";

export type PreviewViewMode = "document" | "print";
export type PreviewMode = "edit" | "view";

interface BaseBlock {
  /** Empty on the continuation of a block that was split across pages. */
  label: string;
}

export interface RichTextBlock extends BaseBlock {
  kind: "richText";
  /** Sanitised HTML (allow-listed marks only, see `sanitiseRichText`). */
  html: string;
}

export interface NumberedStep extends ProcedureStep {
  number: number;
}

/** The fixed words printed with a Step, in the document's language. */
export interface StepLabels {
  warning: string;
  caution: string;
  expectedResult: string;
}

/** One Procedure, or the part of it that fits on a page. Steps themselves are never split. */
export interface ProcedureBlock extends BaseBlock {
  kind: "procedure";
  name: string;
  steps: NumberedStep[];
  stepLabels: StepLabels;
}

export type PreviewBlock = RichTextBlock | ProcedureBlock;

export interface PreviewSection {
  number: number;
  key: SectionKey;
  title: string;
  blocks: PreviewBlock[];
  /** True when this fragment continues a section that started on an earlier page. */
  continued?: boolean;
}

export interface PreviewPage {
  index: number;
  /** Page 1 carries the title block. */
  hasTitle: boolean;
  sections: PreviewSection[];
}

export interface PreviewMeta {
  deviceName: string;
  modelNumber: string;
  manufacturerName: string;
  version: string;
  issueDate: string; // DD-MM-YYYY
}
