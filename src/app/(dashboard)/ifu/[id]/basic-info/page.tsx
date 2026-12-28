import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { BasicInfoFormContainer } from "@/features/ifu-wizard/components/BasicInfoForm.container";
import { getWizardDocument } from "@/features/ifu-wizard/queries";
import { requireSession } from "@/server/services/session";

export const metadata: Metadata = { title: "Basic Info" };

const BasicInfoPage = async ({ params }: PageProps<"/ifu/[id]/basic-info">) => {
  const { id } = await params;
  const { user } = await requireSession(`/ifu/${id}/basic-info`);
  // The layout already 404s foreign documents; this call is served from the per-request cache.
  const doc = await getWizardDocument(id, user.id);
  // WF-05: an exported version is read-only; editing starts with "New version" from the preview or dashboard.
  if (doc.status === "COMPLETED") redirect(`/ifu/${id}/preview`);

  return <BasicInfoFormContainer documentId={doc.id} defaults={doc.basicInfo} />;
};

export default BasicInfoPage;
