ALTER TABLE "Driver" ADD COLUMN "routeId" TEXT;
CREATE INDEX "Driver_routeId_idx" ON "Driver"("routeId");
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
