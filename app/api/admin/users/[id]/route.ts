import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const userUpdateSchema = z.object({
  email: z.string().trim().email().max(150).optional(),
  password: z.string().min(12).max(200).optional(),
  roleId: z.string().cuid().optional(),
  guardianId: z.string().cuid().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "LOCKED"]).optional(),
}).refine((value) => Object.values(value).some((item) => item !== undefined), {
  message: "Indica al menos un campo para actualizar.",
});

export async function PATCH(request: Request, context: RouteContext<"/api/admin/users/[id]">) {
  const identity = await requireAdminPermission("users.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  const parsed = userUpdateSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos del usuario." }, { status: 422 });

  const { id } = await context.params;
  const currentUser = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      status: true,
      professional: { select: { id: true } },
      guardian: { select: { id: true } },
      roles: { select: { role: { select: { name: true } } } },
    },
  });
  if (!currentUser) return NextResponse.json({ error: "Usuario no encontrado." }, { status: 404 });

  const email = parsed.data.email?.toLowerCase();
  if (email && email !== currentUser.email) {
    const duplicate = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (duplicate) return NextResponse.json({ error: "El correo ya está registrado." }, { status: 409 });
  }
  const role = parsed.data.roleId
    ? await prisma.role.findUnique({ where: { id: parsed.data.roleId }, select: { id: true, name: true } })
    : null;
  if (parsed.data.roleId && !role) return NextResponse.json({ error: "Rol no encontrado." }, { status: 404 });
  if ((role?.name === "Trabajador" || role?.name === "Terapeuta") && !currentUser.professional) {
    return NextResponse.json({ error: "Asigna el rol Trabajador desde Especialidades para crear también su perfil profesional." }, { status: 409 });
  }
  const targetRoleName = role?.name ?? currentUser.roles[0]?.role.name;
  const targetIsClientRole = targetRoleName === "Cliente" || targetRoleName === "Representante";
  if (targetIsClientRole && role && !currentUser.guardian && !parsed.data.guardianId) {
    return NextResponse.json({ error: "Vincula un perfil de cliente para habilitar el acceso de Cliente." }, { status: 409 });
  }
  if (parsed.data.guardianId && !targetIsClientRole) {
    return NextResponse.json({ error: "Solo las cuentas Cliente pueden vincularse a un perfil de cliente." }, { status: 422 });
  }
  if (currentUser.guardian && role && role.name !== "Cliente" && role.name !== "Representante") {
    return NextResponse.json({ error: "La cuenta vinculada a un cliente debe conservar el rol Cliente." }, { status: 409 });
  }
  if (parsed.data.guardianId) {
    const guardian = await prisma.guardian.findUnique({ where: { id: parsed.data.guardianId }, select: { id: true, userId: true } });
    if (!guardian) return NextResponse.json({ error: "Perfil de cliente no encontrado." }, { status: 404 });
    if (guardian.userId && guardian.userId !== id) {
      return NextResponse.json({ error: "El perfil de cliente ya está vinculado a otra cuenta." }, { status: 409 });
    }
    if (currentUser.guardian && currentUser.guardian.id !== guardian.id) {
      return NextResponse.json({ error: "La cuenta ya está vinculada a otro perfil de cliente." }, { status: 409 });
    }
  }
  if (currentUser.professional && role && !["Trabajador", "Terapeuta"].includes(role.name)) {
    return NextResponse.json({ error: "La cuenta asociada a un perfil profesional debe conservar el rol Trabajador." }, { status: 409 });
  }
  const isSoleSuperadmin = currentUser.roles.some(({ role: currentRole }) => currentRole.name === "Superadministrador")
    && currentUser.status === "ACTIVE"
    && await prisma.user.count({
      where: {
        id: { not: id },
        status: "ACTIVE",
        roles: { some: { role: { name: "Superadministrador" } } },
      },
    }) === 0;
  const removesSuperadminAccess = (parsed.data.status !== undefined && parsed.data.status !== "ACTIVE")
    || (role !== null && role.name !== "Superadministrador");
  if (isSoleSuperadmin && removesSuperadminAccess) {
    return NextResponse.json({ error: "No puedes desactivar ni quitar el rol del último superadministrador activo." }, { status: 409 });
  }

  const passwordHash = parsed.data.password ? await hashPassword(parsed.data.password) : undefined;
  let user;
  try {
    user = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.user.update({
        where: { id },
        data: {
          ...(email ? { email } : {}),
          ...(parsed.data.status ? { status: parsed.data.status, failedLoginAttempts: 0, lockedUntil: null } : {}),
          ...(passwordHash ? { passwordHash, mustChangePassword: true } : {}),
          ...(role ? { roles: { deleteMany: {}, create: { roleId: role.id } } } : {}),
        },
        select: {
          id: true,
          email: true,
          status: true,
          mustChangePassword: true,
          professional: { select: { id: true } },
          guardian: { select: { id: true } },
          roles: { select: { role: { select: { id: true, name: true } } } },
        },
      });
      if (parsed.data.guardianId && !currentUser.guardian) {
        const linked = await transaction.guardian.updateMany({
          where: { id: parsed.data.guardianId, userId: null },
          data: { userId: id },
        });
        if (linked.count !== 1) throw new Error("GUARDIAN_ALREADY_LINKED");
      }
      if (parsed.data.status) {
        await transaction.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
      }
      await transaction.auditLog.create({
        data: {
          actorId: identity.id,
          action: parsed.data.status ? "USER_STATUS_CHANGED" : "USER_UPDATED",
          entity: "User",
          entityId: id,
          metadata: { email: updated.email, status: updated.status, roleId: role?.id, guardianId: parsed.data.guardianId },
        },
      });
      return { ...updated, guardian: parsed.data.guardianId ? { id: parsed.data.guardianId } : updated.guardian };
    });
  } catch (error) {
    if (error instanceof Error && error.message === "GUARDIAN_ALREADY_LINKED") {
      return NextResponse.json({ error: "El perfil de cliente ya está vinculado a otra cuenta." }, { status: 409 });
    }
    throw error;
  }
  return NextResponse.json({ message: "Usuario actualizado.", user });
}

export async function DELETE(_request: Request, context: RouteContext<"/api/admin/users/[id]">) {
  const identity = await requireAdminPermission("users.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  const { id } = await context.params;
  if (identity.id === id) return NextResponse.json({ error: "No puedes eliminar tu propia cuenta." }, { status: 409 });

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      guardian: { select: { id: true } },
      professional: { select: { id: true } },
      _count: { select: { auditLogs: true } },
      roles: { select: { role: { select: { name: true } } } },
    },
  });
  if (!user) return NextResponse.json({ error: "Usuario no encontrado." }, { status: 404 });
  if (user.guardian || user.professional || user._count.auditLogs) {
    return NextResponse.json({
      error: `No se puede eliminar: la cuenta está asociada a ${user.guardian ? "un perfil de representante" : user.professional ? "un perfil de trabajador" : "registros de auditoría"}. Elimina el perfil correspondiente o cambia el estado de la cuenta para conservar su historial.`,
    }, { status: 409 });
  }
  if (user.status === "ACTIVE" && user.roles.some(({ role }) => role.name === "Superadministrador")) {
    const activeSuperadmins = await prisma.user.count({
      where: { id: { not: id }, status: "ACTIVE", roles: { some: { role: { name: "Superadministrador" } } } },
    });
    if (activeSuperadmins === 0) {
      return NextResponse.json({ error: "No puedes eliminar el último superadministrador activo." }, { status: 409 });
    }
  }

  await prisma.$transaction([
    prisma.user.delete({ where: { id } }),
    prisma.auditLog.create({ data: { actorId: identity.id, action: "USER_DELETED", entity: "User", entityId: id } }),
  ]);
  return NextResponse.json({ message: "Usuario eliminado." });
}
