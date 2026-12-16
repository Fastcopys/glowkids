import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminAnyPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const workerProfileSchema = z.object({
  userId: z.string().cuid(),
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(120),
  specialtyId: z.string().cuid(),
});

export async function POST(request: Request) {
  const identity = await requireAdminAnyPermission("specialties.manage", "content.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const parsed = workerProfileSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos del trabajador." }, { status: 422 });

  const [user, specialty] = await Promise.all([
    prisma.user.findUnique({
      where: { id: parsed.data.userId },
      select: {
        id: true,
        status: true,
        professional: { select: { id: true } },
        roles: { select: { role: { select: { name: true } } } },
      },
    }),
    prisma.specialty.findUnique({ where: { id: parsed.data.specialtyId }, select: { id: true } }),
  ]);
  if (!user) return NextResponse.json({ error: "Cuenta de trabajador no encontrada." }, { status: 404 });
  if (user.professional) return NextResponse.json({ error: "Esta cuenta ya tiene un perfil profesional." }, { status: 409 });
  if (user.status !== "ACTIVE" || !user.roles.some(({ role }) => role.name === "Trabajador" || role.name === "Terapeuta")) {
    return NextResponse.json({ error: "La cuenta debe estar activa y tener el rol Trabajador." }, { status: 409 });
  }
  if (!specialty) return NextResponse.json({ error: "La especialidad seleccionada no existe." }, { status: 404 });

  const professional = await prisma.$transaction(async (transaction) => {
    const created = await transaction.professional.create({
      data: {
        userId: user.id,
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        title: parsed.data.title,
        specialties: { create: { specialtyId: specialty.id } },
      },
      select: { id: true },
    });
    await transaction.auditLog.create({
      data: {
        actorId: identity.id,
        action: "PROFESSIONAL_PROFILE_COMPLETED",
        entity: "Professional",
        entityId: created.id,
        metadata: { userId: user.id, specialtyId: specialty.id },
      },
    });
    return created;
  });

  return NextResponse.json({ message: "Perfil de trabajador completado.", professional }, { status: 201 });
}
