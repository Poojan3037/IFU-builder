import "server-only";

import type { Prisma } from "@/generated/prisma/client";

import type { ComplianceIssue } from "./types";

const issueKey = (issue: { ruleId: string; sectionKey: string; fieldKey?: string | null }) =>
  `${issue.ruleId}|${issue.sectionKey}|${issue.fieldKey ?? ""}`;

/**
 * FR-CMP-07: an advisory dismissed earlier for the same document version stays dismissed when the check re-runs.
 * Matching is by rule, section and field. Blocking issues are never carried over.
 */
export const carryOverDismissals = async (
  tx: Prisma.TransactionClient,
  documentId: string,
  version: string,
  issues: ComplianceIssue[],
): Promise<ComplianceIssue[]> => {
  const previous = await tx.complianceIssue.findMany({
    where: { severity: "ADVISORY", dismissedAt: { not: null }, run: { documentId, version } },
    orderBy: { dismissedAt: "desc" },
    select: { ruleId: true, sectionKey: true, fieldKey: true, dismissedAt: true, dismissReason: true },
  });
  const byKey = new Map<string, (typeof previous)[number]>();
  for (const row of previous) if (!byKey.has(issueKey(row))) byKey.set(issueKey(row), row);

  return issues.map((issue) => {
    const match = issue.severity === "ADVISORY" ? byKey.get(issueKey(issue)) : undefined;
    if (!match?.dismissedAt) return issue;
    return { ...issue, dismissal: { reason: match.dismissReason ?? "", dismissedAt: match.dismissedAt.toISOString() } };
  });
};
