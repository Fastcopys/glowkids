import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ReportAuthorAvatar } from "@/components/report-author-avatar";
import { ReportSourceDocuments, StructuredReportContent } from "@/components/structured-report-content";
import { getPortalIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Informes de avance | Portal de familias", robots: { index: false, follow: false } };
export const instant = false;

export default async function FamilyProgressReportsPage() {
  const identity = await getPortalIdentity();
  if (!identity?.guardianId) redirect("/login");
  if (!identity.permissions.includes("family.reports.view")) notFound();

  const relationships = await prisma.guardianPatientRelationship.findMany({
    where: { guardianId: identity.guardianId, verifiedAt: { not: null }, revokedAt: null },
    select: { patientId: true },
  });
  const reports = await prisma.report.findMany({
    where: {
      patientId: { in: relationships.map(({ patientId }) => patientId) },
      approvedAt: { not: null },
      approvedById: { not: null },
    },
    orderBy: { approvedAt: "desc" },
    select: {
      id: true,
      title: true,
      content: true,
      structuredContent: true,
      approvedAt: true,
      patient: { select: { firstName: true, lastName: true } },
      professional: { select: { firstName: true, lastName: true, profilePhoto: true } },
      documents: { where: { kind: "SOURCE", visibility: "GUARDIAN" }, select: { id: true, name: true, mimeType: true, kind: true } },
    },
  });

  return (
    <section className="portal-content">
      <header className="portal-page-header"><p className="eyebrow">Portal de familias</p><h1>Informes de avance</h1><p>Informes compartidos por el equipo terapéutico y aprobados por el Superadministrador.</p></header>
      {reports.length === 0
        ? <section className="portal-panel"><p className="admin-empty">Aún no hay informes aprobados para tus niños asociados.</p></section>
        : reports.map((report) => {
          if (!report.patient) return null;
          return <article className="portal-panel family-report" key={report.id}>
            <div className="report-author-heading">
              <ReportAuthorAvatar {...report.professional} />
              <div><p className="eyebrow">{report.patient.firstName} {report.patient.lastName}</p><h2>{report.title}</h2></div>
            </div>
            <p>Emitido por {report.professional.firstName} {report.professional.lastName} · {report.approvedAt ? new Intl.DateTimeFormat("es-EC", { dateStyle: "medium" }).format(report.approvedAt) : ""}</p>
            <ReportSourceDocuments documents={report.documents} />
            <StructuredReportContent structuredContent={report.structuredContent} plainText={report.content} sourceDocuments={report.documents} />
          </article>;
        })}
    </section>
  );
}
