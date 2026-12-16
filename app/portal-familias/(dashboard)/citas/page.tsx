import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getPortalIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { statusLabel } from "@/lib/status-labels";

export const metadata: Metadata = { title: "Citas y horarios | Portal de familias", robots: { index: false, follow: false } };
export const instant = false;

export default async function FamilyAppointmentsPage() {
  const identity = await getPortalIdentity();
  if (!identity?.guardianId) redirect("/login");
  if (!identity.permissions.includes("family.appointments.view")) notFound();
  const relationships = await prisma.guardianPatientRelationship.findMany({
    where: { guardianId: identity.guardianId, verifiedAt: { not: null }, revokedAt: null },
    select: { patientId: true },
  });
  const appointments = await prisma.appointment.findMany({
    where: {
      patientId: { in: relationships.map(({ patientId }) => patientId) },
    },
    orderBy: { startsAt: "desc" },
    take: 100,
    select: { id: true, startsAt: true, status: true, patient: { select: { firstName: true, lastName: true } }, service: { select: { name: true } }, professional: { select: { firstName: true, lastName: true } } },
  });
  const whatsappSetting = await prisma.setting.findUnique({ where: { key: "whatsapp_contact_number" }, select: { value: true } });
  const whatsappNumber = typeof whatsappSetting?.value === "string" ? whatsappSetting.value : "593939937996";

  return <section className="portal-content family-appointments-content"><header className="portal-page-header"><p className="eyebrow">Portal de familias</p><h1>Citas y horarios</h1><p>Consulta las citas vinculadas a tus niños asociados.</p></header><section className="portal-panel">{appointments.length === 0 ? <p className="admin-empty">No hay citas registradas.</p> : <div className="admin-table-wrap"><table className="family-appointments-table"><thead><tr><th>Fecha y hora</th><th>Paciente</th><th>Servicio</th><th>Profesional</th><th>Estado</th><th>Contacto</th></tr></thead><tbody>{appointments.map((appointment) => {
    const dateLabel = new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(appointment.startsAt);
    const patientName = appointment.patient ? `${appointment.patient.firstName} ${appointment.patient.lastName}` : "Paciente";
    const message = encodeURIComponent(`Hola, necesito sobre la cita de ${patientName} del ${dateLabel}: `);
    return <tr key={appointment.id}><td data-label="Fecha y hora">{dateLabel}</td><td data-label="Paciente">{patientName}</td><td data-label="Servicio">{appointment.service.name}</td><td data-label="Profesional">{appointment.professional ? `${appointment.professional.firstName} ${appointment.professional.lastName}` : "Por asignar"}</td><td data-label="Estado">{statusLabel(appointment.status)}</td><td data-label="Contacto"><a className="button whatsapp-contact-button" href={`https://wa.me/${whatsappNumber}?text=${message}`} target="_blank" rel="noreferrer"><span className="whatsapp-button-label">WhatsApp</span><span className="whatsapp-button-long-label">Contactar por WhatsApp</span></a></td></tr>;
  })}</tbody></table></div>}</section></section>;
}
