"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";

import { generatePdfAction } from "../actions";
import { downloadUrl, EXPORT_HISTORY_LIMIT, GENERATION_STEPS } from "../constants";
import type { ExportOptionsInput } from "../schema";
import type { ExportRecord, GenerationState } from "../types";

/** Progress labels advance on a timer while the server renders; the real result ends the run. */
const STEP_MS = 600;
const STEP_PROGRESS = [38, 76, 92];

/**
 * Downloads go through the ownership-checked route handler (FR-EXP-07). A `download` link rather than a
 * navigation, so a failed download never replaces the page with an error response.
 */
export const startDownload = (exportId: string) => {
  const link = document.createElement("a");
  link.href = downloadUrl(exportId);
  link.download = "";
  document.body.append(link);
  link.click();
  link.remove();
};

/** Server-side PDF generation (FR-EXP-06). The file downloads as soon as it is ready. A run token lets "Change options" cancel a run that is still pending. */
export const usePdfGeneration = (documentId: string, onComplete: (record: ExportRecord) => void) => {
  const [state, setState] = useState<GenerationState>({ status: "idle" });
  const runRef = useRef(0);

  const generate = async (values: ExportOptionsInput) => {
    const run = ++runRef.current;
    setState({ status: "generating", stepIndex: 0, progress: 6 });
    let step = 0;
    const timer = setInterval(() => {
      if (runRef.current !== run || step >= GENERATION_STEPS.length - 1) return;
      setState({ status: "generating", stepIndex: step + 1, progress: STEP_PROGRESS[step] });
      step += 1;
    }, STEP_MS);

    const result = await generatePdfAction({ documentId, ...values }).catch(() => null);
    clearInterval(timer);
    if (runRef.current !== run) return;

    if (!result?.success) {
      setState({ status: "idle" });
      toast.error(result?.error.message ?? "Couldn't reach the server. Check your connection and try again.");
      return;
    }
    const { record, completedNow } = result.data;
    setState({ status: "ready", exportId: record.id, fileName: record.fileName, durationMs: record.durationMs });
    onComplete(record);
    startDownload(record.id);
    if (completedNow) toast.success("Document marked Completed", { description: "Further changes will need a new version." });
  };

  const reset = () => {
    runRef.current += 1;
    setState({ status: "idle" });
  };

  return { state, generate, reset };
};

export const useExportHistory = (initial: ExportRecord[]) => {
  const [history, setHistory] = useState(initial);
  const add = (record: ExportRecord) => setHistory((current) => [record, ...current].slice(0, EXPORT_HISTORY_LIMIT));
  return { history, add };
};
