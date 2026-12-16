import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const correctionSchema = z.object({
  note: z.string().trim().min(3).max(2000),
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
  const parsed = correctionSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Describe qué debe corregirse." }, { status: 422 });

  const { id } = await context.params;
  const report = await prisma.report.findUnique({
    where: { id },
    select: { id: true, approvedAt: true, patientId: true, therapyPlanId: true },
  });
  if (!report) return NextResponse.json({ error: "Informe no encontrado." }, { status: 404 });
  if (report.approvedAt) return NextResponse.json({ error: "Un informe aprobado no puede enviarse a corrección." }, { status: 409 });

  await prisma.$transaction([
    prisma.report.update({
      where: { id },
      data: { correctionRequestedAt: new Date(), correctionNote: parsed.data.note },
    }),
    prisma.auditLog.create({
      data: {
        actorId: identity.id,
        action: "PROGRESS_REPORT_CORRECTION_REQUESTED",
        entity: "Report",
        entityId: id,
        metadata: { patientId: report.patientId, therapyPlanId: report.therapyPlanId },
      },
    }),
  ]);

  return NextResponse.json({ message: "Informe enviado a corrección.", correctionRequestedAt: new Date().toISOString(), correctionNote: parsed.data.note });
}
