import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReportApprovalManager } from "@/components/report-approval-manager";
import { getAdminIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Informes de avance | Administración GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function ProgressReportsPage() {
  const identity = await getAdminIdentity();
  if (!identity?.roles.includes("Superadministrador")) notFound();

  const reports = await prisma.report.findMany({
    where: { patientId: { not: null }, therapyPlanId: { not: null } },
    orderBy: [{ approvedAt: "asc" }, { createdAt: "desc" }],
    take: 200,
    select: {
      id: true,
      title: true,
      content: true,
      structuredContent: true,
      documents: { where: { kind: "SOURCE" }, select: { id: true, name: true, mimeType: true, kind: true } },
      createdAt: true,
      approvedAt: true,
      correctionRequestedAt: true,
      correctionNote: true,
      approvedBy: { select: { email: true } },
      patient: { select: { firstName: true, lastName: true } },
      professional: { select: { firstName: true, lastName: true, profilePhoto: true } },
    },
  });

  return (
    <section className="admin-content">
      <header className="admin-page-header"><div><p className="eyebrow">Revisión clínica</p><h1>Informes de avance</h1><p>Revisa y aprueba los informes enviados por los trabajadores antes de compartirlos con las familias.</p></div></header>
      <ReportApprovalManager reports={reports.flatMap((report) => report.patient ? [{
        ...report,
        createdAt: report.createdAt.toISOString(),
        approvedAt: report.approvedAt?.toISOString() ?? null,
        correctionRequestedAt: report.correctionRequestedAt?.toISOString() ?? null,
        patient: report.patient,
      }] : [])} />
    </section>
  );
}
