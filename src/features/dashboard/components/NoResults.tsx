"use client";

import { motion } from "motion/react";
import { SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

interface NoResultsProps {
  onClearFilters: () => void;
}

export const NoResults = ({ onClearFilters }: NoResultsProps) => {
  const t = useT();
  return (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex flex-col items-center gap-3 px-6 py-16 text-center"
  >
    <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
      <SearchX aria-hidden className="size-6" />
    </span>
    <div>
      <p className="font-medium">{t("dashboard.noResults")}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t("dashboard.noResultsHint")}</p>
    </div>
    <Button variant="outline" size="sm" onClick={onClearFilters}>
      {t("dashboard.clearFilters")}
    </Button>
  </motion.div>
);
};
