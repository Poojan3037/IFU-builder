"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import type { DocumentStatus } from "@/features/ifu-wizard/types";
import { type ActionResult, fail, fromZodError, ok } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent } from "@/server/services/audit";
import { runCompliance } from "@/server/services/compliance/engine";
import { loadComplianceSnapshot } from "@/server/services/compliance/snapshot";
import { DocumentNotFoundError } from "@/server/services/documents/get-owned-document";
import { getSession } from "@/server/services/session";

import { carryOverDismissals } from "./dismissals";
import { dismissIssueSchema, runCheckSchema } from "./schema";
import type { ComplianceIssue, LooksGoodItem } from "./types";

export interface RunCheckData {
  runId: string;
  status: DocumentStatus;
  blockingCount: number;
  advisoryCount: number;
  issues: ComplianceIssue[];
  looksGood: LooksGoodItem[];
}

/** FR-CMP-01: runs the rule engine server-side, stores the run and its issues, and sets READY when nothing blocks. */
export const runCheckAction = async (input: unknown): Promise<ActionResult<RunCheckData>> => {
  const session = await getSession();
  if (!session) return fail("UNAUTHENTICATED", "Please sign in again.");

  const parsed = runCheckSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    const { documentId, status, snapshot } = await loadComplianceSnapshot(parsed.data.documentId, session.user.id);
    if (snapshot.profile.category === null || snapshot.profile.riskClass === null) {
      return fail("VALIDATION", "Complete Step 2 (Category & Risk) before running the compliance check.");
    }

    const { findings, looksGood } = runCompliance(snapshot);
    const blockingCount = findings.filter((finding) => finding.severity === "BLOCKING").length;
    const advisoryCount = findings.length - blockingCount;
    const fresh: ComplianceIssue[] = findings.map((finding) => ({ id: randomUUID(), ...finding }));
    // COMPLETED documents keep their status; the lifecycle only moves between DRAFT and READY here.
    const nextStatus: DocumentStatus = status === "COMPLETED" ? status : blockingCount === 0 ? "READY" : "DRAFT";

    const { runId, issues } = await prisma.$transaction(async (tx) => {
      // Ownership and soft-delete are re-checked in the write itself, closing the check-then-write race.
      const doc = await tx.ifuDocument.findFirst({
        where: { id: documentId, ownerId: session.user.id, deletedAt: null },
        select: { version: true, status: true },
      });
      if (!doc) throw new DocumentNotFoundError();
      // Re-read inside the tx: an export may have completed the document since the snapshot was loaded.
      if (doc.status !== "COMPLETED" && nextStatus !== "COMPLETED") {
        await tx.ifuDocument.updateMany({ where: { id: documentId, status: { not: "COMPLETED" } }, data: { status: nextStatus } });
      }

      // FR-CMP-07: dismissals are kept for this document version, so carry them onto matching advisories.
      const issues = await carryOverDismissals(tx, documentId, doc.version, fresh);

      await tx.complianceRun.updateMany({ where: { documentId, isStale: false }, data: { isStale: true } });
      const run = await tx.complianceRun.create({
        data: {
          documentId,
          version: doc.version,
          blockingCount,
          advisoryCount,
          issues: {
            create: issues.map(({ id, ruleId, severity, sectionKey, fieldKey, title, message, dismissal }) => ({
              id,
              ruleId,
              severity,
              sectionKey,
              fieldKey,
              title,
              message,
              dismissedAt: dismissal ? new Date(dismissal.dismissedAt) : null,
              dismissReason: dismissal?.reason ?? null,
            })),
          },
        },
        select: { id: true },
      });
      await recordAuditEvent(
        { userId: session.user.id, action: "CHECK_RUN", documentId, meta: { runId: run.id, blockingCount, advisoryCount } },
        tx,
      );
      return { runId: run.id, issues };
    });

    revalidatePath("/dashboard");
    return ok({ runId, status: nextStatus, blockingCount, advisoryCount, issues, looksGood });
  } catch (error) {
    if (error instanceof DocumentNotFoundError) return fail("NOT_FOUND", "Document not found.");
    console.error("runCheckAction failed", { userId: session.user.id, documentId: parsed.data.documentId, error });
    return fail("INTERNAL", "Couldn't run the compliance check. Please try again.");
  }
};

/**
 * FR-CMP-07: dismiss an advisory issue on the document's current run, with an optional reason.
 * Blocking issues can never be dismissed. Recorded in the audit trail.
 */
export const dismissIssueAction = async (input: unknown): Promise<ActionResult<{ dismissedAt: string }>> => {
  const session = await getSession();
  if (!session) return fail("UNAUTHENTICATED", "Please sign in again.");

  const parsed = dismissIssueSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const { documentId, issueId, reason } = parsed.data;

  try {
    const dismissedAt = await prisma.$transaction(async (tx) => {
      // The issue must belong to the current (non-stale) run of a document this user owns.
      const issue = await tx.complianceIssue.findFirst({
        where: {
          id: issueId,
          severity: "ADVISORY",
          run: { isStale: false, document: { id: documentId, ownerId: session.user.id, deletedAt: null, status: { not: "COMPLETED" } } },
        },
        select: { id: true, ruleId: true, sectionKey: true, dismissedAt: true },
      });
      if (!issue) throw new DocumentNotFoundError();
      if (issue.dismissedAt) return issue.dismissedAt;

      const now = new Date();
      await tx.complianceIssue.update({ where: { id: issue.id }, data: { dismissedAt: now, dismissReason: reason } });
      await recordAuditEvent(
        {
          userId: session.user.id,
          action: "ISSUE_DISMISSED",
          documentId,
          meta: { issueId: issue.id, ruleId: issue.ruleId, sectionKey: issue.sectionKey, reason },
        },
        tx,
      );
      return now;
    });
    return ok({ dismissedAt: dismissedAt.toISOString() });
  } catch (error) {
    if (error instanceof DocumentNotFoundError) return fail("NOT_FOUND", "That issue is no longer current. Re-run the check.");
    console.error("dismissIssueAction failed", { userId: session.user.id, documentId, error });
    return fail("INTERNAL", "Couldn't dismiss the issue. Please try again.");
  }
};
