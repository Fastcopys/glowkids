import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const therapyPlanSchema = z.object({
  professionalId: z.string().cuid(),
  title: z.string().trim().min(3).max(160),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await getAdminIdentity();
  if (!identity?.roles.includes("Superadministrador")) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const parsed = therapyPlanSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa la terapia y el trabajador seleccionado." }, { status: 422 });

  const { id: patientId } = await context.params;
  const [patient, professional] = await Promise.all([
    prisma.patient.findUnique({ where: { id: patientId }, select: { id: true } }),
    prisma.professional.findUnique({
      where: { id: parsed.data.professionalId },
      select: { id: true, user: { select: { status: true, roles: { select: { role: { select: { name: true } } } } } } },
    }),
  ]);
  if (!patient) return NextResponse.json({ error: "Niño no encontrado." }, { status: 404 });
  if (!professional || professional.user?.status !== "ACTIVE" || !professional.user.roles.some(({ role }) => role.name === "Trabajador" || role.name === "Terapeuta")) {
    return NextResponse.json({ error: "Selecciona un trabajador con una cuenta activa." }, { status: 422 });
  }

  const plan = await prisma.$transaction(async (transaction) => {
    const createdPlan = await transaction.therapyPlan.create({
      data: {
        patientId,
        professionalId: professional.id,
        title: parsed.data.title,
        status: "ACTIVE",
      },
      select: { id: true },
    });
    await transaction.auditLog.create({
      data: {
        actorId: identity.id,
        action: "THERAPY_PLAN_ASSIGNED",
        entity: "TherapyPlan",
        entityId: createdPlan.id,
        metadata: { patientId, professionalId: professional.id },
      },
    });
    return createdPlan;
  });

  return NextResponse.json({ message: "Terapia asignada correctamente.", plan }, { status: 201 });
}
