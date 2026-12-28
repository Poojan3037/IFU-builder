-- CreateTable
CREATE TABLE "step_picture" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "step_picture_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "step_picture_storageKey_key" ON "step_picture"("storageKey");

-- CreateIndex
CREATE INDEX "step_picture_ownerId_createdAt_idx" ON "step_picture"("ownerId", "createdAt");

-- AddForeignKey
ALTER TABLE "step_picture" ADD CONSTRAINT "step_picture_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
