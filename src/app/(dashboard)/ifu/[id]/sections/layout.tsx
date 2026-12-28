import { notFound, redirect } from "next/navigation";

import { SectionsStoreProvider } from "@/features/sections/components/SectionsStore.context";
import { SectionsWorkspaceContainer } from "@/features/sections/components/SectionsWorkspace.container";
import { getWizardDocument } from "@/features/ifu-wizard/queries";
import { getSectionsWorkspace } from "@/features/sections/queries";
import { DocumentNotFoundError } from "@/server/services/documents/get-owned-document";
import { requireSession } from "@/server/services/session";

/** Keeps the top bar, section nav and the client copy of the content alive while moving between sections. */
const SectionsLayout = async ({ children, params }: LayoutProps<"/ifu/[id]/sections">) => {
  const { id } = await params;
  const { user } = await requireSession(`/ifu/${id}/sections`);

  const [data, doc] = await Promise.all([getSectionsWorkspace(id, user.id), getWizardDocument(id, user.id)]).catch((error: unknown) => {
    if (error instanceof DocumentNotFoundError) notFound();
    throw error;
  });
  // WF-05: an exported version is read-only; editing starts with "New version" from the preview or dashboard.
  if (doc.status === "COMPLETED") redirect(`/ifu/${id}/preview`);

  // WF-01: Step 3 needs Steps 1 and 2 to be valid.
  if (!data.basicInfoValid) redirect(`/ifu/${id}/basic-info`);
  if (!data.categoryRiskValid) redirect(`/ifu/${id}/category-risk`);

  const fields = Object.fromEntries(Object.entries(data.content).map(([key, content]) => [key, content.fields]));

  const procedures = Object.fromEntries(Object.entries(data.content).map(([key, content]) => [key, content.procedures]));

  return (
    <SectionsStoreProvider
      initial={{ fields, procedures, completeKeys: data.completeKeys, reviewKeys: data.reviewKeys, structured: data.structured }}
    >
      <SectionsWorkspaceContainer documentId={data.documentId} deviceName={data.deviceName || "Untitled IFU"} applicable={data.applicable}>
        {children}
      </SectionsWorkspaceContainer>
    </SectionsStoreProvider>
  );
};

export default SectionsLayout;
