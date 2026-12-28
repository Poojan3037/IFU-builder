"use client";

import { AnimatePresence, motion } from "motion/react";

import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatRelative } from "@/lib/dates";
import { EASE_OUT_EXPO } from "@/lib/motion";
import { useT } from "@/lib/i18n/client";

import type { DashboardDocument, RowActionHandlers } from "../types";
import { DocumentRowActions } from "./DocumentRowActions";

const MotionRow = motion.create(TableRow);

interface DocumentsTableProps {
  documents: DashboardDocument[];
  now: string;
  rowActions: RowActionHandlers;
}

export const DocumentsTable = ({ documents, now, rowActions }: DocumentsTableProps) => {
  const t = useT();
  return (
  <div className="hidden md:block">
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/40 hover:bg-muted/40">
          <TableHead className="pl-4">{t("dashboard.columns.device")}</TableHead>
          <TableHead>{t("dashboard.columns.category")}</TableHead>
          <TableHead>{t("dashboard.columns.risk")}</TableHead>
          <TableHead>{t("dashboard.columns.status")}</TableHead>
          <TableHead>{t("dashboard.columns.lastEdited")}</TableHead>
          <TableHead className="pr-4 text-right">
            <span className="sr-only">{t("dashboard.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <AnimatePresence initial={true}>
          {documents.map((doc, index) => (
            <MotionRow
              key={doc.id}
              layout="position"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT_EXPO, delay: Math.min(index * 0.04, 0.4) } }}
              exit={{ opacity: 0, x: -16, transition: { duration: 0.2 } }}
              className="group"
            >
              <TableCell className="pl-4">
                <div className="flex items-center gap-3">
                  <CategoryIcon category={doc.category} className="transition-transform duration-300 group-hover:scale-110" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{doc.deviceName || t("common.untitledDevice")}</p>
                    <p className="font-mono text-xs text-muted-foreground">{doc.modelNumber ? t("common.model", { model: doc.modelNumber }) : t("common.noModel")}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground">{doc.category ? t(`category.${doc.category}`) : "—"}</TableCell>
              <TableCell>
                {doc.riskClass ? <RiskBadge riskClass={doc.riskClass} /> : <span className="text-muted-foreground">—</span>}
              </TableCell>
              <TableCell>
                <StatusBadge status={doc.status} />
              </TableCell>
              <TableCell className="text-muted-foreground">
                <time dateTime={doc.updatedAt} title={formatDate(doc.updatedAt)}>
                  {formatRelative(doc.updatedAt, new Date(now))}
                </time>
              </TableCell>
              <TableCell className="pr-4">
                <DocumentRowActions doc={doc} actions={rowActions} />
              </TableCell>
            </MotionRow>
          ))}
        </AnimatePresence>
      </TableBody>
    </Table>
  </div>
);
};
