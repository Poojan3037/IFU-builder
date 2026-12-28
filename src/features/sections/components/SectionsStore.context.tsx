"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import type { SectionKey } from "@/features/ifu-wizard/types";

import { type Procedure, type ProcedureUpdate, withEditableDefaults } from "../procedures";
import type { StructuredValues } from "../schema";

type FieldMap = Partial<Record<SectionKey, Record<string, string>>>;
type ProcedureMap = Partial<Record<SectionKey, Record<string, Procedure[]>>>;
type CompleteMap = Partial<Record<SectionKey, boolean>>;

export interface SectionsStoreInitial {
  fields: FieldMap;
  procedures: ProcedureMap;
  completeKeys: SectionKey[];
  /** Sections whose Steps were converted from older text and await review. */
  reviewKeys: SectionKey[];
  structured: StructuredValues;
}

interface SectionsStore {
  fields: FieldMap;
  procedures: ProcedureMap;
  complete: CompleteMap;
  needsReview: CompleteMap;
  structured: StructuredValues;
  setField: (section: SectionKey, field: string, value: string) => void;
  updateProcedures: (section: SectionKey, field: string, update: ProcedureUpdate) => void;
  /** Pictures still uploading; leaving or completing a section waits for them. */
  pendingUploads: number;
  trackUpload: (change: 1 | -1) => void;
  setComplete: (section: SectionKey, value: boolean) => void;
  setStructured: (patch: Partial<StructuredValues>) => void;
}

const SectionsStoreContext = createContext<SectionsStore | null>(null);

interface SectionsStoreProviderProps {
  initial: SectionsStoreInitial;
  children: ReactNode;
}

/**
 * Client copy of the document's section content, seeded from the server. It keeps edits alive while
 * moving between sections (the layout persists); autosave and Mark Complete write them back to the database.
 */
export const SectionsStoreProvider = ({ initial, children }: SectionsStoreProviderProps) => {
  const [fields, setFields] = useState<FieldMap>(initial.fields);
  const [complete, setCompleteMap] = useState<CompleteMap>(() =>
    Object.fromEntries(initial.completeKeys.map((key) => [key, true])),
  );
  const [procedures, setProcedureMap] = useState<ProcedureMap>(initial.procedures);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [needsReview, setNeedsReview] = useState<CompleteMap>(() => Object.fromEntries(initial.reviewKeys.map((key) => [key, true])));
  const [structured, setStructuredState] = useState<StructuredValues>(initial.structured);

  const value: SectionsStore = {
    fields,
    procedures,
    complete,
    needsReview,
    structured,
    setField: (section, field, next) => setFields((prev) => ({ ...prev, [section]: { ...prev[section], [field]: next } })),
    updateProcedures: (section, field, update) =>
      setProcedureMap((prev) => ({
        ...prev,
        [section]: { ...prev[section], [field]: update(withEditableDefaults(field, prev[section]?.[field])) },
      })),
    pendingUploads,
    trackUpload: (change) => setPendingUploads((count) => count + change),
    setComplete: (section, next) => {
      setCompleteMap((prev) => ({ ...prev, [section]: next }));
      // Marking a section complete is the author's confirmation that converted Steps are right.
      if (next) setNeedsReview((prev) => ({ ...prev, [section]: false }));
    },
    setStructured: (patch) => setStructuredState((prev) => ({ ...prev, ...patch })),
  };

  return <SectionsStoreContext.Provider value={value}>{children}</SectionsStoreContext.Provider>;
};

export const useSectionsStore = (): SectionsStore => {
  const store = useContext(SectionsStoreContext);
  if (!store) throw new Error("useSectionsStore must be used inside SectionsStoreProvider");
  return store;
};
