import "server-only";

import { renderToBuffer } from "@react-pdf/renderer";

import { selectSymbols } from "@/features/export/symbols";
import type { DocumentSource } from "@/features/preview/build-document";

import type { PictureFiles } from "../pictures/load";
import { registerFonts } from "./fonts";
import { IfuPdfDocument, type PdfOptions } from "./template";

export interface GeneratedPdf {
  bytes: Uint8Array;
  durationMs: number;
}

/** Server-side PDF generation (FR-EXP-06). Logs a duration metric for the p95 < 3 s target (NFR Observability). */
export const generateIfuPdf = async (source: DocumentSource, options: PdfOptions, pictures: PictureFiles): Promise<GeneratedPdf> => {
  registerFonts();
  const symbols = selectSymbols({
    profile: source.profile,
    structured: source.structured,
    manufacturerType: source.manufacturerType,
    modelNumber: source.modelNumber,
  });

  const startedAt = performance.now();
  // Called as a function (it has no hooks) so the root element is the react-pdf <Document> renderToBuffer expects.
  const buffer = await renderToBuffer(IfuPdfDocument({ source, options, symbols, pictures }));
  const durationMs = Math.round(performance.now() - startedAt);

  console.info(JSON.stringify({ metric: "pdf.generate.duration_ms", value: durationMs, bytes: buffer.byteLength, locale: options.locale }));
  return { bytes: new Uint8Array(buffer), durationMs };
};
