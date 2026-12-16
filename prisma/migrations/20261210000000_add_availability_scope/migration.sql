ALTER TABLE "Availability"
ADD COLUMN "professionalId" TEXT,
ADD COLUMN "branchId" TEXT;

CREATE INDEX "Availability_professionalId_branchId_startsAt_endsAt_idx"
ON "Availability"("professionalId", "branchId", "startsAt", "endsAt");

ALTER TABLE "Availability"
ADD CONSTRAINT "Availability_professionalId_fkey"
FOREIGN KEY ("professionalId") REFERENCES "Professional"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Availability"
ADD CONSTRAINT "Availability_branchId_fkey"
FOREIGN KEY ("branchId") REFERENCES "Branch"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
