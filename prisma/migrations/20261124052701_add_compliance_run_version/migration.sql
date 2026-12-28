-- AlterTable
ALTER TABLE "compliance_run" ADD COLUMN     "version" TEXT NOT NULL DEFAULT 'v1.0';

-- Backfill: existing runs belong to their document's current version.
UPDATE "compliance_run" AS r SET "version" = d."version" FROM "ifu_document" AS d WHERE r."documentId" = d."id";
