import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/auth";
import { ResponsiveSidebar } from "@/components/responsive-sidebar";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const identity = await getAdminIdentity();
  if (!identity) redirect("/login");
  const canSee = (...permissions: string[]) => permissions.some((permission) => identity.permissions.includes(permission));
  const navigation = [
    { href: "/admin", label: "Resumen", permissions: ["dashboard.view"] },
    { href: "/admin/citas", label: "Citas", permissions: ["appointments.view"] },
    { href: "/admin/especialidades", label: "Especialidades", permissions: ["specialties.manage", "content.update"] },
    { href: "/admin/pagos", label: "Pagos", permissions: ["payments.view"] },
    { href: "/admin/eventos", label: "Eventos", permissions: ["content.view"] },
    { href: "/admin/auditoria", label: "Auditoría", permissions: ["audit.view"] },
    { href: "/admin/pacientes", label: "Pacientes y planes", permissions: ["therapy.manage"] },
    { href: "/admin/informes", label: "Informes de avance", permissions: ["reports.approve"] },
    { href: "/admin/usuarios", label: "Usuarios", permissions: ["users.view"] },
    { href: "/admin/seguridad", label: "Seguridad", permissions: ["users.update"] },
  ];
  const visibleNavigation = navigation.filter((item) => canSee(...item.permissions));
  const homeHref = visibleNavigation[0]?.href;

  return (
    <div className="admin-shell">
      <ResponsiveSidebar className="admin-sidebar">
        {homeHref
          ? <Link className="brand" href={homeHref}><span className="brand-mark" aria-hidden="true"><span /><span /><span /></span><span><strong>Glow</strong>Kids</span></Link>
          : <span className="brand"><span className="brand-mark" aria-hidden="true"><span /><span /><span /></span><span><strong>Glow</strong>Kids</span></span>}
        <nav aria-label="Panel administrativo">
          {visibleNavigation.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          {identity.roles.includes("Superadministrador") && <Link href="/admin/roles">Roles y accesos</Link>}
        </nav>
        <div className="admin-user">
          <div className="admin-user-identity">
            <span className="admin-user-avatar" aria-hidden="true">A</span>
            <div className="admin-user-details">
              <span className="admin-user-email">{identity.email}</span>
              <small className="admin-user-role">{identity.roles.join(", ")}</small>
            </div>
          </div>
          <form action="/api/admin/auth/logout" method="post">
            <button className="admin-logout-button" type="submit">Cerrar sesión</button>
          </form>
        </div>
      </ResponsiveSidebar>
      <main className="admin-main">
        {identity.mustChangePassword && (
          <div className="admin-warning" role="status">
            Debes cambiar la contraseña temporal antes de continuar con operaciones sensibles.
            <Link href="/admin/cambiar-password">Cambiar contraseña</Link>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
