"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { exportOptionsSchema, type ExportOptionsInput } from "../schema";
import type { DeviceSymbol, ExportRecord } from "../types";
import { startDownload, useExportHistory, usePdfGeneration } from "./Export.hooks";
import { ExportPresentation } from "./Export.presentation";

interface ExportContainerProps {
  documentId: string;
  defaultFileName: string;
  contentPageCount: number;
  symbols: DeviceSymbol[];
  initialHistory: ExportRecord[];
}

export const ExportContainer = ({
  documentId,
  defaultFileName,
  contentPageCount,
  symbols,
  initialHistory,
}: ExportContainerProps) => {
  const form = useForm<ExportOptionsInput>({
    resolver: zodResolver(exportOptionsSchema),
    defaultValues: {
      fileName: defaultFileName,
      language: "en",
      coverPage: false,
      symbolGlossary: true,
      watermark: false,
    },
  });
  const [coverPage, symbolGlossary, watermark, language] = useWatch({
    control: form.control,
    name: ["coverPage", "symbolGlossary", "watermark", "language"],
  });
  const toggles = { coverPage, symbolGlossary, watermark };

  const { history, add } = useExportHistory(initialHistory);
  const { state, generate, reset } = usePdfGeneration(documentId, add);

  const onSubmit = form.handleSubmit((values) => {
    void generate({ ...values, watermark: toggles.watermark });
  });

  return (
    <ExportPresentation
      documentId={documentId}
      form={form}
      onSubmit={onSubmit}
      toggles={toggles}
      language={language}
      contentPageCount={contentPageCount}
      symbols={symbols}
      generation={state}
      onDownload={startDownload}
      onGenerateAgain={reset}
      history={history}
    />
  );
};
