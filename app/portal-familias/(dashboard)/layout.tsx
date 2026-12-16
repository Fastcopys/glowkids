import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPortalIdentity } from "@/lib/auth";
import { ResponsiveSidebar } from "@/components/responsive-sidebar";

export default async function FamilyPortalLayout({ children }: { children: ReactNode }) {
  const identity = await getPortalIdentity();
  if (!identity || !identity.guardianId || !identity.roles.some((role) => role === "Cliente" || role === "Representante")) {
    redirect("/login");
  }
  const homeHref = identity.permissions.includes("family.view")
    ? "/portal-familias"
    : identity.permissions.includes("family.appointments.view")
      ? "/portal-familias/citas"
      : identity.permissions.includes("family.documents.view")
        ? "/portal-familias/documentos"
        : identity.permissions.includes("family.reports.view")
          ? "/portal-familias/informes"
          : null;

  return (
    <div className="portal-shell">
      <ResponsiveSidebar className="portal-sidebar">
        {homeHref
          ? <Link className="brand" href={homeHref}><span className="brand-mark" aria-hidden="true"><span /><span /><span /></span><span><strong>Glow</strong>Kids</span></Link>
          : <span className="brand"><span className="brand-mark" aria-hidden="true"><span /><span /><span /></span><span><strong>Glow</strong>Kids</span></span>}
        <nav>
          {identity.permissions.includes("family.view") && <Link href="/portal-familias">Resumen</Link>}
          {identity.permissions.includes("family.appointments.view") && <Link href="/portal-familias/citas">Citas y horarios</Link>}
          {identity.permissions.includes("family.documents.view") && <Link href="/portal-familias/documentos">Documentos</Link>}
          {identity.permissions.includes("family.reports.view") && <Link href="/portal-familias/informes">Informes de avance</Link>}
        </nav>
        <div className="portal-user"><span>{identity.email}</span><form action="/api/portal/auth/logout" method="post"><button type="submit">Cerrar sesión</button></form></div>
      </ResponsiveSidebar>
      <main className="portal-main">{children}</main>
    </div>
  );
}
