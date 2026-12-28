"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { newVersionAction } from "@/features/versioning/actions";

import { deleteDocumentAction, duplicateDocumentAction } from "../actions";
import { SEARCH_DEBOUNCE_MS } from "../constants";
import { useT } from "@/lib/i18n/client";

import type { DashboardDocument, DocumentFilters, RowActionHandlers } from "../types";
import { parseFilters } from "../utils";

type FilterPatch = Partial<Record<keyof DocumentFilters, string | number | null>>;

/** URL-backed filters (FR-DASH-03/04); the server page re-renders on every change. */
export const useDocumentFilters = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const filters = parseFilters(new URLSearchParams(searchParams.toString()));
  const [search, setSearch] = useState(filters.q);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const navigate = (href: string) => startTransition(() => router.replace(href, { scroll: false }));

  const updateParams = (patch: FilterPatch) => {
    const params = new URLSearchParams(window.location.search);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === null || value === "" || value === "ALL" || value === 1) params.delete(key);
      else params.set(key, String(value));
    });
    if (!("page" in patch)) params.delete("page");
    const query = params.toString();
    navigate(query ? `${pathname}?${query}` : pathname);
  };

  const onSearchChange = (value: string) => {
    setSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => updateParams({ q: value.trim() }), SEARCH_DEBOUNCE_MS);
  };

  const clearFilters = () => {
    clearTimeout(timer.current);
    setSearch("");
    navigate(pathname);
  };

  const hasActiveFilters = Boolean(filters.q) || filters.status !== "ALL" || filters.risk !== "ALL";

  return {
    filters,
    search,
    isPending,
    hasActiveFilters,
    onSearchChange,
    onStatusChange: (status: string) => updateParams({ status }),
    onRiskChange: (risk: string) => updateParams({ risk }),
    onPageChange: (page: number) => updateParams({ page }),
    clearFilters,
  };
};

/** Row lifecycle actions: delete (FR-DASH-07), duplicate (9.2) and new version from COMPLETED (9.1, WF-05). */
export const useRowActions = (): RowActionHandlers => {
  const t = useT();
  const router = useRouter();
  const [busy, startTransition] = useTransition();

  const onDelete = (doc: DashboardDocument) =>
    startTransition(async () => {
      const result = await deleteDocumentAction({ id: doc.id });
      if (!result.success) {
        toast.error(result.error.message);
        return;
      }
      toast.success(t("dashboard.actions.deleted"), { description: t("dashboard.actions.deletedHint") });
      router.refresh();
    });

  // On success the action redirects to the copy's Step 1, so only failures come back.
  const onDuplicate = (doc: DashboardDocument) =>
    startTransition(async () => {
      const result = await duplicateDocumentAction({ id: doc.id });
      if (result && !result.success) toast.error(result.error.message);
    });

  const onNewVersion = (doc: DashboardDocument, version: string) =>
    startTransition(async () => {
      const result = await newVersionAction({ id: doc.id, version });
      if (!result.success) {
        toast.error(result.error.message);
        return;
      }
      toast.success(`Started ${result.data.version}`, { description: "The exported version is kept unchanged." });
      router.push(`/ifu/${doc.id}/basic-info`);
    });

  return { onDelete, onDuplicate, onNewVersion, busy };
};
