import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TherapistReportManager } from "@/components/therapist-report-manager";
import { getPortalIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Informes de avance | Portal del trabajador", robots: { index: false, follow: false } };
export const instant = false;

export default async function TherapistReportsPage() {
  const identity = await getPortalIdentity();
  if (!identity?.professionalId) redirect("/login");
  if (!identity.permissions.includes("therapy.update")) notFound();

  const plans = await prisma.therapyPlan.findMany({
    where: { professionalId: identity.professionalId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      patient: { select: { firstName: true, lastName: true } },
    },
  });
  const reports = await prisma.report.findMany({
    where: {
      professionalId: identity.professionalId,
      therapyPlanId: { in: plans.map(({ id }) => id) },
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      therapyPlanId: true,
      title: true,
      content: true,
      structuredContent: true,
      approvedAt: true,
      correctionRequestedAt: true,
      correctionNote: true,
      updatedAt: true,
      documents: { where: { kind: "SOURCE" }, select: { id: true, name: true, mimeType: true, kind: true } },
      professional: { select: { firstName: true, lastName: true, profilePhoto: true } },
    },
  });

  return (
    <section className="portal-content">
      <header className="portal-page-header">
        <p className="eyebrow">Portal del trabajador</p>
        <h1>Informes de avance</h1>
        <p>Selecciona un paciente para enviar su informe al Superadministrador.</p>
      </header>
      {plans.length === 0
        ? <section className="portal-panel"><p className="admin-empty">No tienes planes terapéuticos asignados.</p></section>
        : <TherapistReportManager plans={plans} reports={reports.map((report) => ({
          ...report,
          approvedAt: report.approvedAt?.toISOString() ?? null,
          correctionRequestedAt: report.correctionRequestedAt?.toISOString() ?? null,
          updatedAt: report.updatedAt.toISOString(),
        }))} />}
    </section>
  );
}
