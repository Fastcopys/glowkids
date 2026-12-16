import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TherapistPatientReports } from "@/components/therapist-patient-reports";
import { getPortalIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Pacientes asignados | GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function TherapistPatientsPage() {
  const identity = await getPortalIdentity();
  if (!identity?.professionalId) redirect("/login");
  if (!identity.permissions.includes("therapy.view")) notFound();
  const professionalId = identity.professionalId;
  const plans = await prisma.therapyPlan.findMany({
    where: { professionalId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, patient: { select: { id: true, firstName: true, lastName: true } } },
  });
  const patientIds = [...new Set(plans.map(({ patient }) => patient.id))];
  const reports = await prisma.report.findMany({
    where: { professionalId, patientId: { in: patientIds } },
    orderBy: { createdAt: "desc" },
    select: { id: true, patientId: true, title: true, content: true, structuredContent: true, createdAt: true, approvedAt: true, documents: { where: { kind: "SOURCE" }, select: { id: true, name: true, mimeType: true, kind: true } }, professional: { select: { firstName: true, lastName: true, profilePhoto: true } } },
  });
  const patients = [...new Map(plans.map(({ patient }) => [patient.id, patient])).values()].map((patient) => ({
    id: patient.id,
    name: `${patient.firstName} ${patient.lastName}`.trim(),
    reports: reports
      .filter((report) => report.patientId === patient.id)
      .map((report) => ({
        id: report.id,
        title: report.title,
        content: report.content,
        structuredContent: report.structuredContent,
        documents: report.documents,
        createdAt: report.createdAt.toISOString(),
        approvedAt: report.approvedAt?.toISOString() ?? null,
        professional: report.professional,
      })),
  }));

  return <section className="portal-content"><header className="portal-page-header"><p className="eyebrow">Portal del trabajador</p><h1>Pacientes asignados</h1><p>Selecciona un paciente para consultar sus informes de avance.</p></header>{patients.length === 0 ? <section className="portal-panel"><p className="admin-empty">No tienes pacientes terapéuticos asignados.</p></section> : <TherapistPatientReports patients={patients} />}</section>;
}
