import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const permissionsSchema = z.object({
  permissionIds: z.array(z.string().cuid()).max(200),
});

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await getAdminIdentity();
  if (!identity?.roles.includes("Superadministrador")) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = permissionsSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "La lista de permisos no es válida." }, { status: 422 });

  const { id } = await context.params;
  const role = await prisma.role.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!role) return NextResponse.json({ error: "Rol no encontrado." }, { status: 404 });
  if (role.name === "Superadministrador") {
    return NextResponse.json({ error: "Los permisos del Superadministrador están protegidos." }, { status: 409 });
  }

  const permissionIds = [...new Set(parsed.data.permissionIds)];
  const validPermissions = await prisma.permission.count({ where: { id: { in: permissionIds } } });
  if (validPermissions !== permissionIds.length) {
    return NextResponse.json({ error: "Uno o más permisos no existen." }, { status: 422 });
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.rolePermission.deleteMany({ where: { roleId: id } });
    if (permissionIds.length) {
      await transaction.rolePermission.createMany({
        data: permissionIds.map((permissionId) => ({ roleId: id, permissionId })),
      });
    }
    await transaction.auditLog.create({
      data: {
        actorId: identity.id,
        action: "ROLE_PERMISSIONS_UPDATED",
        entity: "Role",
        entityId: id,
        metadata: { roleName: role.name, permissionIds },
      },
    });
  });

  return NextResponse.json({ message: `Permisos de ${role.name} actualizados.` });
}
