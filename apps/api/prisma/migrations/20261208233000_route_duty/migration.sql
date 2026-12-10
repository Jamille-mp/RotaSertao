ALTER TABLE "User" ADD COLUMN "driverId" TEXT;
ALTER TABLE "DailyScale" ADD COLUMN "dutyFiscalId" TEXT;

CREATE UNIQUE INDEX "User_driverId_key" ON "User"("driverId");
CREATE UNIQUE INDEX "DailyScale_operationDate_dutyFiscalId_key" ON "DailyScale"("operationDate", "dutyFiscalId");

ALTER TABLE "User" ADD CONSTRAINT "User_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DailyScale" ADD CONSTRAINT "DailyScale_dutyFiscalId_fkey" FOREIGN KEY ("dutyFiscalId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
