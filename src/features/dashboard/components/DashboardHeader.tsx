import { Magnetic, Reveal } from "@/components/shared/motion";
import { getT } from "@/lib/i18n/server";

import { CreateIfuButton } from "./CreateIfuButton";

export const DashboardHeader = async () => {
  const t = await getT();
  return (
  <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div className="space-y-1">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("dashboard.title")}</h1>
      <p className="text-sm text-muted-foreground">{t("dashboard.subtitle")}</p>
    </div>
    <Magnetic strength={0.2}>
      <CreateIfuButton label={t("dashboard.create")} className="h-10 gap-2 px-4 shadow-lg shadow-primary/25" />
    </Magnetic>
  </Reveal>
);
};
