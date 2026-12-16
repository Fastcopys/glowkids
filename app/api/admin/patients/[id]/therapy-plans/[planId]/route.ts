import { NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string; planId: string }> }) {
  const identity = await getAdminIdentity();
  if (!identity?.roles.includes("Superadministrador")) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  const { id: patientId, planId } = await context.params;
  const plan = await prisma.therapyPlan.findFirst({
    where: { id: planId, patientId },
    select: { id: true, title: true, professionalId: true },
  });
  if (!plan) return NextResponse.json({ error: "Terapia no encontrada para este niño." }, { status: 404 });

  await prisma.$transaction(async (transaction) => {
    await transaction.therapyPlan.delete({
      where: { id: plan.id },
    });
    await transaction.auditLog.create({
      data: {
        actorId: identity.id,
        action: "THERAPY_PLAN_REMOVED",
        entity: "TherapyPlan",
        entityId: plan.id,
        metadata: { patientId, professionalId: plan.professionalId, title: plan.title },
      },
    });
  });

  return NextResponse.json({ message: "Terapia quitada correctamente." });
}
