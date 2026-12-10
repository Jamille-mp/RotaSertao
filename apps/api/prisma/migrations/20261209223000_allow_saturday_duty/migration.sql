ALTER TABLE "Driver" DROP CONSTRAINT "Driver_dutyWeekday_check";
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_dutyWeekday_check" CHECK ("dutyWeekday" BETWEEN 1 AND 6);
