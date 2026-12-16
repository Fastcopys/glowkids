import { NextResponse } from "next/server";
import { requireAdminAnyPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { specialtyCreateSchema } from "@/lib/specialty-content";

export async function POST(request: Request) {
  const identity = await requireAdminAnyPermission("specialties.manage", "content.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = specialtyCreateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Revisa los datos de la especialidad." }, { status: 422 });
  }

  const slug = parsed.data.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const existing = await prisma.specialty.findFirst({
    where: { OR: [{ slug }, { name: { equals: parsed.data.name, mode: "insensitive" } }] },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json({ error: "Ya existe una especialidad con ese nombre." }, { status: 409 });
  }

  const specialty = await prisma.$transaction(async (transaction) => {
    const created = await transaction.specialty.create({
      data: { ...parsed.data, slug },
    });
    await transaction.auditLog.create({
      data: { actorId: identity.id, action: "SPECIALTY_CREATED", entity: "Specialty", entityId: created.id },
    });
    return created;
  });

  return NextResponse.json({ message: "Especialidad creada.", specialty }, { status: 201 });
}
