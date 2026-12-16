import { NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await getAdminIdentity();
  if (!identity?.roles.includes("Superadministrador")) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  const { id } = await context.params;
  const report = await prisma.report.findUnique({
    where: { id },
    select: { id: true, patientId: true, therapyPlanId: true, approvedAt: true },
  });
  if (!report) return NextResponse.json({ error: "Informe no encontrado." }, { status: 404 });
  if (!report.patientId || !report.therapyPlanId) {
    return NextResponse.json({ error: "Este informe no está asociado a un niño y un plan terapéutico." }, { status: 409 });
  }
  if (report.approvedAt) return NextResponse.json({ error: "El informe ya fue aprobado." }, { status: 409 });

  try {
    await prisma.$transaction(async (transaction) => {
      const updated = await transaction.report.updateMany({
        where: { id, approvedAt: null },
        data: { approvedAt: new Date(), approvedById: identity.id, correctionRequestedAt: null, correctionNote: null },
      });
      if (updated.count !== 1) throw new Error("REPORT_ALREADY_APPROVED");
      await transaction.document.updateMany({
        where: { reportId: id, kind: { in: ["SOURCE", "IMAGE"] } },
        data: { visibility: "GUARDIAN" },
      });
      await transaction.auditLog.create({
        data: {
          actorId: identity.id,
          action: "PROGRESS_REPORT_APPROVED",
          entity: "Report",
          entityId: id,
          metadata: { patientId: report.patientId, therapyPlanId: report.therapyPlanId },
        },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "REPORT_ALREADY_APPROVED") {
      return NextResponse.json({ error: "El informe ya fue aprobado." }, { status: 409 });
    }
    throw error;
  }

  return NextResponse.json({ message: "Informe aprobado.", approvedAt: new Date().toISOString(), approvedBy: identity.email });
}
