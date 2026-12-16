import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UserManager } from "@/components/user-manager";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Usuarios | Administración GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminUsersPage() {
  const identity = await requireAdminPermission("users.view");
  if (!identity) notFound();
  const canManageUsers = identity.permissions.includes("users.update");
  const [roles, users, guardians, patients, specialties] = await Promise.all([
    prisma.role.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 100, select: { id: true, email: true, status: true, mustChangePassword: true, professional: { select: { id: true } }, guardian: { select: { id: true } }, roles: { select: { role: { select: { id: true, name: true } } } } } }),
    canManageUsers
      ? prisma.guardian.findMany({ where: { userId: null }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], select: { id: true, firstName: true, lastName: true, phone: true, email: true } })
      : Promise.resolve([]),
    canManageUsers
      ? prisma.patient.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }], select: { id: true, firstName: true, lastName: true } })
      : Promise.resolve([]),
    canManageUsers
      ? prisma.specialty.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } })
      : Promise.resolve([]),
  ]);
  return <section className="admin-content"><header className="admin-page-header"><div><p className="eyebrow">Acceso y permisos</p><h1>Usuarios</h1><p>Crear cuentas y controlar estados de acceso.</p></div></header><UserManager roles={roles} guardians={guardians} patients={patients} specialties={specialties} canManage={canManageUsers} initialUsers={users} /></section>;
}
