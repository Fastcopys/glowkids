import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminStatusForm } from "@/components/admin-status-form";
import { AdminAppointmentForm } from "@/components/admin-appointment-form";
import { CollapsibleAdminForm } from "@/components/collapsible-admin-form";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Citas | Administración GlowKids", robots: { index: false, follow: false } };
export const instant = false;

const statuses = [
  { value: "PENDING", label: "Pendiente" },
  { value: "CONFIRMED", label: "Confirmada" },
  { value: "RESCHEDULED", label: "Reprogramada" },
  { value: "CANCELLED", label: "Cancelada" },
  { value: "ATTENDED", label: "Atendida" },
  { value: "NO_SHOW", label: "No asistió" },
];

export default async function AdminAppointmentsPage() {
  const identity = await requireAdminPermission("appointments.view");
  if (!identity) notFound();

  const appointments = await prisma.appointment.findMany({
    take: 100,
    orderBy: [{ startsAt: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      startsAt: true,
      endsAt: true,
      status: true,
      patient: { select: { firstName: true, lastName: true } },
      guardian: { select: { firstName: true, lastName: true, phone: true } },
      service: { select: { name: true } },
      professional: { select: { firstName: true, lastName: true } },
    },
  });

  const canCreate = identity.permissions.includes("appointments.create");
  const [specialties, professionals, patients] = canCreate
    ? await Promise.all([
        prisma.specialty.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
        prisma.professional.findMany({
          where: {
            user: {
              status: "ACTIVE",
              roles: { some: { role: { name: { in: ["Trabajador", "Terapeuta"] } } } },
            },
          },
          orderBy: { firstName: "asc" },
          select: { id: true, firstName: true, lastName: true, specialties: { select: { specialtyId: true } } },
        }),
        prisma.patient.findMany({
          orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
          select: { id: true, firstName: true, lastName: true },
        }),
      ])
    : [[], [], []];

  return (
    <section className="admin-content">
      <header className="admin-page-header"><div><p className="eyebrow">Gestión operativa</p><h1>Citas</h1><p>Confirma, reprograma o registra la asistencia.</p></div></header>
      {canCreate && (
        <CollapsibleAdminForm buttonLabel="Nueva cita" title="Nueva cita">
          <AdminAppointmentForm
            specialties={specialties}
            professionals={professionals.map((professional) => ({
              id: professional.id,
              name: `${professional.firstName} ${professional.lastName}`.trim(),
              specialtyIds: professional.specialties.map(({ specialtyId }) => specialtyId),
            }))}
            patients={patients.map((patient) => ({ id: patient.id, name: `${patient.firstName} ${patient.lastName}`.trim() }))}
          />
        </CollapsibleAdminForm>
      )}
      <section className="admin-panel">
        {appointments.length === 0 ? <p className="admin-empty">No hay citas registradas.</p> : (
          <div className="admin-table-wrap">
            <table>
              <thead><tr><th>Fecha y hora</th><th>Paciente</th><th>Representante</th><th>Servicio</th><th>Profesional</th><th>Estado</th></tr></thead>
              <tbody>{appointments.map((appointment) => (
                <tr key={appointment.id}>
                  <td>{new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(appointment.startsAt)}</td>
                  <td>{appointment.patient ? `${appointment.patient.firstName} ${appointment.patient.lastName}`.trim() : "Sin paciente"}</td>
                  <td>{appointment.guardian ? `${appointment.guardian.firstName} ${appointment.guardian.lastName}`.trim() : "Sin representante"}<small>{appointment.guardian?.phone}</small></td>
                  <td>{appointment.service.name}</td>
                  <td>{appointment.professional ? `${appointment.professional.firstName} ${appointment.professional.lastName}` : "Sin preferencia"}</td>
                  <td><AdminStatusForm endpoint={`/api/admin/appointments/${appointment.id}`} value={appointment.status} options={statuses} allowReschedule /></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
