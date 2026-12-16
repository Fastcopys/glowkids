import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPortalIdentity } from "@/lib/auth";
import { ResponsiveSidebar } from "@/components/responsive-sidebar";

export default async function TherapistPortalLayout({ children }: { children: ReactNode }) {
  const identity = await getPortalIdentity();
  if (!identity || !identity.professionalId || !identity.roles.some((role) => role === "Trabajador" || role === "Terapeuta")) redirect("/login");

  const homeHref = identity.permissions.includes("appointments.view") ? "/portal-terapeutas" : "/portal-terapeutas/perfil";
  return (
    <div className="portal-shell">
      <ResponsiveSidebar className="portal-sidebar">
        <Link className="brand" href={homeHref}>
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
          <span><strong>Glow</strong>Kids</span>
        </Link>
        <nav>
          {identity.permissions.includes("appointments.view") && <Link href="/portal-terapeutas">Agenda</Link>}
          {identity.permissions.includes("therapy.view") && <Link href="/portal-terapeutas/pacientes">Pacientes</Link>}
          {identity.permissions.includes("therapy.update") && <Link href="/portal-terapeutas/informes">Informes de avance</Link>}
          <Link href="/portal-terapeutas/perfil">Mi perfil</Link>
        </nav>
        <div className="portal-user">
          <span>{identity.professional ? `${identity.professional.firstName} ${identity.professional.lastName}` : identity.email}</span>
          <small>{identity.professional?.title ?? identity.email}</small>
          <form action="/api/portal/auth/logout" method="post"><button type="submit">Cerrar sesión</button></form>
        </div>
      </ResponsiveSidebar>
      <main className="portal-main">{children}</main>
    </div>
  );
}
