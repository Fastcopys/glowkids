import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getPortalIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { statusLabel } from "@/lib/status-labels";

export const metadata: Metadata = { title: "Resumen familiar | GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function FamilyPortalPage() {
  const identity = await getPortalIdentity();
  if (!identity?.guardianId) redirect("/login");
  if (!identity.permissions.includes("family.view")) notFound();

  const relationships = await prisma.guardianPatientRelationship.findMany({
    where: { guardianId: identity.guardianId, verifiedAt: { not: null }, revokedAt: null },
    select: { patient: { select: { id: true, firstName: true, lastName: true, birthDate: true } } },
  });
  const patientIds = relationships.map(({ patient }) => patient.id);
  const [appointments, plans] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] },
        OR: [{ patientId: { in: patientIds } }, { guardianId: identity.guardianId }],
      },
      orderBy: { startsAt: "asc" },
      take: 10,
      select: { id: true, startsAt: true, status: true, service: { select: { name: true } }, professional: { select: { firstName: true, lastName: true } } },
    }),
    prisma.therapyPlan.findMany({
      where: { patientId: { in: patientIds } },
      orderBy: { updatedAt: "desc" },
      take: 10,
      select: { id: true, title: true, status: true, goals: { select: { id: true, title: true, status: true } } },
    }),
  ]);

  return (
    <section className="portal-content">
      <header className="portal-page-header"><p className="eyebrow">Portal de familias</p><h1>Resumen</h1><p>Información autorizada para tu familia.</p></header>
      <div className="portal-stat-grid">
        <article><span>Niños asociados</span><strong>{relationships.length}</strong></article>
        <article><span>Próximas citas</span><strong>{appointments.length}</strong></article>
        <article><span>Planes activos</span><strong>{plans.length}</strong></article>
      </div>
      <section className="portal-panel"><h2>Próximas citas</h2>{appointments.length === 0 ? <p className="admin-empty">No hay citas próximas.</p> : <div className="admin-table-wrap"><table><thead><tr><th>Fecha</th><th>Servicio</th><th>Profesional</th><th>Estado</th></tr></thead><tbody>{appointments.map((appointment) => <tr key={appointment.id}><td>{new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(appointment.startsAt)}</td><td>{appointment.service.name}</td><td>{appointment.professional ? `${appointment.professional.firstName} ${appointment.professional.lastName}` : "Por asignar"}</td><td>{statusLabel(appointment.status)}</td></tr>)}</tbody></table></div>}</section>
      <section className="portal-panel"><h2>Objetivos compartidos</h2>{plans.length === 0 ? <p className="admin-empty">No hay objetivos compartidos.</p> : plans.map((plan) => <article className="portal-plan" key={plan.id}><h3>{plan.title}</h3><p>{statusLabel(plan.status)}</p><ul>{plan.goals.map((goal) => <li key={goal.id}>{goal.title} · {statusLabel(goal.status)}</li>)}</ul></article>)}</section>
    </section>
  );
}
