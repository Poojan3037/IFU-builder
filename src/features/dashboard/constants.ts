import type { MessageKey } from "@/lib/i18n";

import type { RiskFilter, StatusFilter } from "./types";

export const PAGE_SIZE = 20;
export const SEARCH_DEBOUNCE_MS = 300;

export const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "READY", label: "Ready" },
  { value: "COMPLETED", label: "Completed" },
];

export const RISK_FILTER_OPTIONS: { value: RiskFilter; label: string }[] = [
  { value: "ALL", label: "All classes" },
  { value: "A", label: "Class A" },
  { value: "B", label: "Class B" },
  { value: "C", label: "Class C" },
  { value: "D", label: "Class D" },
];

export const EMPTY_STATE_STEPS = [
  { title: "dashboard.steps.describe", description: "dashboard.steps.describeHint" },
  { title: "dashboard.steps.classify", description: "dashboard.steps.classifyHint" },
  { title: "dashboard.steps.write", description: "dashboard.steps.writeHint" },
] as const satisfies { title: MessageKey; description: MessageKey }[];
