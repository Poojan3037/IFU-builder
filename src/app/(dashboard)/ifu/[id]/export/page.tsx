import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ExportContainer } from "@/features/export/components/Export.container";
import { getExportHistory } from "@/features/export/queries";
import { selectSymbols } from "@/features/export/symbols";
import { buildExportFileName } from "@/features/export/utils";
import { buildPreviewSections, paginate } from "@/features/preview/build-document";
import { getPreviewData } from "@/features/preview/queries";
import { DocumentNotFoundError } from "@/server/services/documents/get-owned-document";
import { requireSession } from "@/server/services/session";

export const metadata: Metadata = { title: "Export & Download" };

const ExportPage = async ({ params }: PageProps<"/ifu/[id]/export">) => {
  const { id } = await params;
  const { user } = await requireSession(`/ifu/${id}/export`);

  const [{ status, source, hasPassingCheck }, history] = await Promise.all([
    getPreviewData(id, user.id),
    getExportHistory(id, user.id),
  ]).catch((error: unknown) => {
    if (error instanceof DocumentNotFoundError) notFound();
    throw error;
  });
  // Export needs a current compliance run with no blocking issues (FR-PRV-06); completed documents can re-export.
  if (status !== "COMPLETED" && !hasPassingCheck) redirect(`/ifu/${id}/compliance`);

  const symbols = selectSymbols({
    profile: source.profile,
    structured: source.structured,
    manufacturerType: source.manufacturerType,
    modelNumber: source.modelNumber,
  });

  return (
    <ExportContainer
      documentId={id}
      defaultFileName={buildExportFileName(source.deviceName, source.version)}
      contentPageCount={paginate(buildPreviewSections(source)).length}
      symbols={symbols.map(({ id: symbolId, label, glyph }) => ({ id: symbolId, label, glyph }))}
      initialHistory={history}
    />
  );
};

export default ExportPage;
