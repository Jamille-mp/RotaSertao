ALTER TABLE "Driver" ADD COLUMN "dutyWeekday" INTEGER;
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_dutyWeekday_check" CHECK ("dutyWeekday" BETWEEN 1 AND 5);
CREATE UNIQUE INDEX "Driver_routeId_dutyWeekday_key" ON "Driver"("routeId", "dutyWeekday");

CREATE TABLE "AssociationPolicy" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "startMonth" VARCHAR(7) NOT NULL
);
CREATE TABLE "AssociationContribution" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "driverId" TEXT NOT NULL REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "month" VARCHAR(7) NOT NULL,
  "amountCents" INTEGER NOT NULL CHECK ("amountCents" > 0),
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "AssociationContribution_driverId_month_key" ON "AssociationContribution"("driverId", "month");
CREATE INDEX "AssociationContribution_month_idx" ON "AssociationContribution"("month");
CREATE TABLE "AssociationExpense" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "month" VARCHAR(7) NOT NULL,
  "category" VARCHAR(24) NOT NULL,
  "description" VARCHAR(160) NOT NULL,
  "amountCents" INTEGER NOT NULL CHECK ("amountCents" > 0),
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AssociationExpense_month_idx" ON "AssociationExpense"("month");
