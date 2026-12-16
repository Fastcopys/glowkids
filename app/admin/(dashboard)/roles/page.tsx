import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RolePermissionManager } from "@/components/role-permission-manager";
import { getAdminIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Roles y accesos | Administración GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function RolesPage() {
  const identity = await getAdminIdentity();
  if (!identity?.roles.includes("Superadministrador")) notFound();

  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { users: true } },
        permissions: { select: { permission: { select: { id: true, key: true } } } },
      },
    }),
    prisma.permission.findMany({ orderBy: { key: "asc" }, select: { id: true, key: true, description: true } }),
  ]);

  return (
    <section className="admin-content">
      <header className="admin-page-header"><div><p className="eyebrow">Acceso y permisos</p><h1>Roles y accesos</h1><p>Elige las secciones y acciones disponibles para cada rol.</p></div></header>
      <RolePermissionManager roles={roles} permissions={permissions} />
    </section>
  );
}
