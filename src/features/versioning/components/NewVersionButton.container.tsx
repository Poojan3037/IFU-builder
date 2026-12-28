"use client";

import { GitBranchPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { newVersionAction } from "../actions";

import { NewVersionDialog } from "./NewVersionDialog";

interface NewVersionButtonContainerProps {
  documentId: string;
  deviceName: string;
  currentVersion: string;
}

/** "New version" from the read-only view of a COMPLETED document (9.1, WF-05). */
export const NewVersionButtonContainer = ({ documentId, deviceName, currentVersion }: NewVersionButtonContainerProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const confirm = (version: string) =>
    startTransition(async () => {
      const result = await newVersionAction({ id: documentId, version });
      if (!result.success) {
        toast.error(result.error.message);
        return;
      }
      toast.success(`Started ${result.data.version}`, { description: "The exported version is kept unchanged." });
      router.push(`/ifu/${documentId}/basic-info`);
    });

  return (
    <>
      <Button variant="outline" size="sm" className="h-8" disabled={isPending} onClick={() => setOpen(true)}>
        <GitBranchPlus /> <span className="max-sm:sr-only">New version</span>
      </Button>
      <NewVersionDialog open={open} onOpenChange={setOpen} deviceName={deviceName} currentVersion={currentVersion} onConfirm={confirm} />
    </>
  );
};
