"use client";

import { Copy, Download, Eye, GitBranchPlus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { getStepPath } from "@/features/ifu-wizard/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useT } from "@/lib/i18n/client";

import type { DashboardDocument, RowActionHandlers } from "../types";
import { NewVersionDialog } from "@/features/versioning/components/NewVersionDialog";

interface DocumentRowActionsProps {
  doc: DashboardDocument;
  actions: RowActionHandlers;
}

export const DocumentRowActions = ({ doc, actions }: DocumentRowActionsProps) => {
  const t = useT();
  const name = doc.deviceName || t("common.untitledDevice");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const isCompleted = doc.status === "COMPLETED";

  return (
    <div className="flex items-center justify-end gap-1">
      {isCompleted ? (
        <>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/ifu/${doc.id}/preview`} aria-label={`${t("dashboard.actions.view")} ${name}`}>
              <Eye aria-hidden /> {t("dashboard.actions.view")}
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/ifu/${doc.id}/export`} aria-label={`${t("dashboard.actions.export")} ${name}`}>
              <Download aria-hidden /> {t("dashboard.actions.export")}
            </Link>
          </Button>
        </>
      ) : (
        <Button asChild variant="outline" size="sm">
          <Link href={getStepPath(doc.id, doc.lastStep)} aria-label={`${t("dashboard.actions.edit")} ${name}`}>
            <Pencil aria-hidden /> {t("dashboard.actions.edit")}
          </Link>
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={t("dashboard.actions.more", { name })}>
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {isCompleted && (
            <DropdownMenuItem disabled={actions.busy} onSelect={() => setVersionOpen(true)}>
              <GitBranchPlus aria-hidden /> {t("dashboard.actions.newVersion")}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem disabled={actions.busy} onSelect={() => actions.onDuplicate(doc)}>
            <Copy aria-hidden /> {t("dashboard.actions.duplicate")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" disabled={actions.busy} onSelect={() => setConfirmOpen(true)}>
            <Trash2 aria-hidden /> {t("dashboard.actions.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("dashboard.actions.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("dashboard.actions.deleteBody", { name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => actions.onDelete(doc)}>
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {isCompleted && (
        <NewVersionDialog
          open={versionOpen}
          onOpenChange={setVersionOpen}
          deviceName={doc.deviceName}
          currentVersion={doc.version}
          onConfirm={(version) => actions.onNewVersion(doc, version)}
        />
      )}
    </div>
  );
};
