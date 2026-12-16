import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getPortalIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { statusLabel } from "@/lib/status-labels";

export const metadata: Metadata = { title: "Agenda del trabajador | GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function TherapistPortalPage() {
  const identity = await getPortalIdentity();
  if (!identity?.professionalId) redirect("/login");
  if (!identity.permissions.includes("appointments.view")) notFound();
  const appointments = await prisma.appointment.findMany({
    where: { professionalId: identity.professionalId, startsAt: { gte: new Date() }, status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] } },
    orderBy: { startsAt: "asc" },
    take: 50,
    select: { id: true, startsAt: true, status: true, patient: { select: { firstName: true, lastName: true } }, service: { select: { name: true } } },
  });

  return <section className="portal-content"><header className="portal-page-header"><p className="eyebrow">Portal del trabajador</p><h1>Agenda personal</h1><p>Próximas citas asignadas.</p></header><section className="portal-panel">{appointments.length === 0 ? <p className="admin-empty">No hay citas próximas.</p> : <div className="admin-table-wrap"><table><thead><tr><th>Fecha</th><th>Paciente</th><th>Servicio</th><th>Estado</th></tr></thead><tbody>{appointments.map((appointment) => <tr key={appointment.id}><td>{new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(appointment.startsAt)}</td><td>{appointment.patient ? `${appointment.patient.firstName} ${appointment.patient.lastName}` : "Pendiente de vincular"}</td><td>{appointment.service.name}</td><td>{statusLabel(appointment.status)}</td></tr>)}</tbody></table></div>}</section></section>;
}
