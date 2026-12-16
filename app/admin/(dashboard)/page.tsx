import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { statusLabel } from "@/lib/status-labels";

export const metadata: Metadata = { title: "Administración | GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminPage() {
  const identity = await requireAdminPermission("dashboard.view");
  if (!identity) notFound();

  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [pendingAppointments, todayAppointments, latestAppointments] = await Promise.all([
    prisma.appointment.count({ where: { status: "PENDING" } }),
    prisma.appointment.count({ where: { startsAt: { gte: now, lt: tomorrow } } }),
    prisma.appointment.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        startsAt: true,
        status: true,
        guardian: { select: { firstName: true, lastName: true } },
        service: { select: { name: true } },
      },
    }),
  ]);

  return (
    <section className="admin-content">
      <header className="admin-page-header">
        <div><p className="eyebrow">Resumen operativo</p><h1>Buen día, GlowKids.</h1><p>Visión general de citas recientes.</p></div>
        <Link className="button" href="/admin/citas">Ver agenda</Link>
      </header>
      <div className="admin-stat-grid">
        <article><span>Citas pendientes</span><strong>{pendingAppointments}</strong><small>Requieren confirmación</small></article>
        <article><span>Citas próximas</span><strong>{todayAppointments}</strong><small>Próximas 24 horas</small></article>
      </div>
      <section className="admin-panel">
        <div className="admin-panel-heading"><h2>Citas recientes</h2><Link href="/admin/citas">Ver todas</Link></div>
        {latestAppointments.length === 0 ? (
          <p className="admin-empty">Todavía no hay citas registradas.</p>
        ) : (
          <div className="admin-table-wrap">
            <table>
              <thead><tr><th>Representante</th><th>Servicio</th><th>Fecha</th><th>Estado</th></tr></thead>
              <tbody>{latestAppointments.map((appointment) => (
                <tr key={appointment.id}>
                  <td>{appointment.guardian ? `${appointment.guardian.firstName} ${appointment.guardian.lastName}`.trim() : "Sin representante"}</td>
                  <td>{appointment.service.name}</td>
                  <td>{new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(appointment.startsAt)}</td>
                  <td><span className={`status-badge status-${appointment.status.toLowerCase()}`}>{statusLabel(appointment.status)}</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
