import { NextResponse } from "next/server";
import { z } from "zod";
import { getPortalIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const sessionSchema = z.object({
  therapyPlanId: z.string().cuid(),
  performedAt: z.string().datetime({ local: true }),
  activities: z.string().trim().min(10).max(3000),
  evolution: z.string().trim().min(10).max(3000),
  recommendations: z.union([z.literal(""), z.string().trim().max(3000)]),
});

export async function POST(request: Request) {
  const identity = await getPortalIdentity();
  if (!identity?.professionalId || !identity.roles.some((role) => role === "Trabajador" || role === "Terapeuta") || !identity.permissions.includes("therapy.update")) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const parsed = sessionSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos de la sesión." }, { status: 422 });

  const plan = await prisma.therapyPlan.findFirst({
    where: { id: parsed.data.therapyPlanId, professionalId: identity.professionalId },
    select: { id: true, patientId: true },
  });
  if (!plan) return NextResponse.json({ error: "Plan terapéutico no asignado." }, { status: 404 });

  const session = await prisma.sessionRecord.create({
    data: {
      therapyPlanId: plan.id,
      performedAt: new Date(`${parsed.data.performedAt}:00-05:00`),
      activities: parsed.data.activities,
      evolution: parsed.data.evolution,
      recommendations: parsed.data.recommendations || null,
    },
  });
  await prisma.auditLog.create({
    data: {
      actorId: identity.id,
      action: "THERAPY_SESSION_RECORDED",
      entity: "SessionRecord",
      entityId: session.id,
      metadata: { therapyPlanId: plan.id, patientId: plan.patientId },
    },
  });

  return NextResponse.json({ message: "Sesión registrada.", sessionId: session.id }, { status: 201 });
}
