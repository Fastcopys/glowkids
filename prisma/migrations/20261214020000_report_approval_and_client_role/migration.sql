ALTER TABLE "Report"
ADD COLUMN "patientId" TEXT,
ADD COLUMN "therapyPlanId" TEXT,
ADD COLUMN "approvedById" TEXT;

CREATE INDEX "Report_patientId_approvedAt_idx" ON "Report"("patientId", "approvedAt");

ALTER TABLE "Report"
ADD CONSTRAINT "Report_patientId_fkey"
FOREIGN KEY ("patientId") REFERENCES "Patient"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Report"
ADD CONSTRAINT "Report_therapyPlanId_fkey"
FOREIGN KEY ("therapyPlanId") REFERENCES "TherapyPlan"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Report"
ADD CONSTRAINT "Report_approvedById_fkey"
FOREIGN KEY ("approvedById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
