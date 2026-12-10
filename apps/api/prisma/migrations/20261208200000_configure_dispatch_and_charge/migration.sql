BEGIN;
ALTER TABLE "Route" ADD COLUMN "departureFeeEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ScaleEntry" ADD COLUMN "plannedTime" VARCHAR(5);
ALTER TABLE "Trip" ADD COLUMN "plannedTime" VARCHAR(5);
-- Existing receivables remain chargeable; a new trip does not assume a fee.
ALTER TABLE "Trip" ADD COLUMN "feeExpected" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Trip" ALTER COLUMN "feeExpected" SET DEFAULT false;
COMMIT;
