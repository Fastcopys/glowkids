CREATE TYPE "ReportDocumentKind" AS ENUM ('ATTACHMENT', 'SOURCE', 'IMAGE');

ALTER TABLE "Report"
ADD COLUMN "structuredContent" TEXT;

ALTER TABLE "Document"
ADD COLUMN "mimeType" TEXT NOT NULL DEFAULT 'application/octet-stream',
ADD COLUMN "kind" "ReportDocumentKind" NOT NULL DEFAULT 'ATTACHMENT';
