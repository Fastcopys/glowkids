import { NextResponse } from "next/server";
import { requireAdminAnyPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { specialtyUpdateSchema } from "@/lib/specialty-content";

type SpecialtyRouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: SpecialtyRouteContext) {
  const identity = await requireAdminAnyPermission("specialties.manage", "content.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const parsed = specialtyUpdateSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos de la especialidad." }, { status: 422 });

  const { id } = await context.params;
  const current = await prisma.specialty.findUnique({ where: { id }, select: { id: true } });
  if (!current) return NextResponse.json({ error: "Especialidad no encontrada." }, { status: 404 });

  const slug = parsed.data.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const duplicate = await prisma.specialty.findFirst({
    where: { id: { not: id }, OR: [{ slug }, { name: { equals: parsed.data.name, mode: "insensitive" } }] },
    select: { id: true },
  });
  if (duplicate) return NextResponse.json({ error: "Ya existe una especialidad con ese nombre." }, { status: 409 });

  const specialty = await prisma.$transaction(async (transaction) => {
    const updated = await transaction.specialty.update({ where: { id }, data: { ...parsed.data, slug } });
    await transaction.auditLog.create({ data: { actorId: identity.id, action: "SPECIALTY_UPDATED", entity: "Specialty", entityId: id } });
    return updated;
  });
  return NextResponse.json({ message: "Especialidad actualizada.", specialty });
}

export async function DELETE(_request: Request, context: SpecialtyRouteContext) {
  const identity = await requireAdminAnyPermission("specialties.manage", "content.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  const { id } = await context.params;
  const specialty = await prisma.specialty.findUnique({
    where: { id },
    select: {
      id: true,
      _count: { select: { professionals: true, services: true } },
    },
  });
  if (!specialty) return NextResponse.json({ error: "Especialidad no encontrada." }, { status: 404 });

  if (specialty._count.professionals || specialty._count.services) {
    return NextResponse.json({
      error: `No se puede eliminar: está asignada a ${specialty._count.professionals} trabajador(es) y ${specialty._count.services} servicio(s).`,
    }, { status: 409 });
  }

  await prisma.$transaction([
    prisma.specialty.delete({ where: { id } }),
    prisma.auditLog.create({ data: { actorId: identity.id, action: "SPECIALTY_DELETED", entity: "Specialty", entityId: id } }),
  ]);
  return NextResponse.json({ message: "Especialidad eliminada." });
}
