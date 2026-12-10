BEGIN;

ALTER TABLE "ScaleEntry" ADD COLUMN "queuePosition" INTEGER;
UPDATE "ScaleEntry" SET "queuePosition" = "position";
ALTER TABLE "ScaleEntry" ALTER COLUMN "queuePosition" SET NOT NULL;
CREATE UNIQUE INDEX "ScaleEntry_scaleId_queuePosition_key" ON "ScaleEntry"("scaleId", "queuePosition");

CREATE TABLE "Trip" (
    "id" TEXT NOT NULL,
    "scaleEntryId" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "departedAt" TIMESTAMP(3),
    "returnedAt" TIMESTAMP(3),
    "feeAmount" DECIMAL(10,2) NOT NULL,
    CONSTRAINT "Trip_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Trip_scaleEntryId_fkey" FOREIGN KEY ("scaleEntryId") REFERENCES "ScaleEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Trip_scaleEntryId_sequence_key" ON "Trip"("scaleEntryId", "sequence");
CREATE UNIQUE INDEX "Trip_one_active_per_entry" ON "Trip"("scaleEntryId") WHERE "active";
CREATE INDEX "Trip_departedAt_idx" ON "Trip"("departedAt");

-- Existing financial timestamps are not evidence of departure or return times.
INSERT INTO "Trip" ("id", "scaleEntryId", "sequence", "active", "feeAmount")
SELECT 'legacy_' || e."id", e."id", 1, e."patioStatus" = 'IN_TRANSIT',
       COALESCE(f."amount", r."feeAmount")
FROM "ScaleEntry" e
JOIN "DailyScale" s ON s."id" = e."scaleId"
JOIN "Route" r ON r."id" = s."routeId"
LEFT JOIN "Fee" f ON f."scaleEntryId" = e."id"
WHERE e."patioStatus" = 'IN_TRANSIT' OR f."id" IS NOT NULL;

ALTER TABLE "Fee" ADD COLUMN "tripId" TEXT;
UPDATE "Fee" f SET "tripId" = t."id" FROM "Trip" t WHERE f."scaleEntryId" = t."scaleEntryId";
ALTER TABLE "Fee" ALTER COLUMN "tripId" SET NOT NULL;
CREATE UNIQUE INDEX "Fee_tripId_key" ON "Fee"("tripId");
ALTER TABLE "Fee" ADD CONSTRAINT "Fee_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Fee" DROP COLUMN "scaleEntryId";

COMMIT;
