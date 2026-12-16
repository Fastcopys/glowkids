import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Auditoría | Administración GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminAuditPage() {
  const identity = await requireAdminPermission("audit.view");
  if (!identity) notFound();

  const logs = await prisma.auditLog.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      action: true,
      entity: true,
      entityId: true,
      createdAt: true,
      actor: { select: { email: true } },
    },
  });

  return (
    <section className="admin-content">
      <header className="admin-page-header"><div><p className="eyebrow">Trazabilidad</p><h1>Auditoría</h1><p>Registro de acciones administrativas importantes.</p></div><div className="export-actions"><a className="button" href="/api/admin/export?type=appointments">Exportar citas</a><a className="button" href="/api/admin/export?type=payments">Exportar pagos</a></div></header>
      <section className="admin-panel">
        {logs.length === 0 ? <p className="admin-empty">No hay acciones registradas.</p> : (
          <div className="admin-table-wrap">
            <table>
              <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Entidad</th></tr></thead>
              <tbody>{logs.map((log) => (
                <tr key={log.id}>
                  <td>{new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(log.createdAt)}</td>
                  <td>{log.actor?.email ?? "Sistema"}</td>
                  <td>{log.action}</td>
                  <td>{log.entity} · {log.entityId.slice(0, 8)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
