import { NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/auth";
import { removePrivateReportFile } from "@/lib/private-report-files";
import { prisma } from "@/lib/prisma";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await getAdminIdentity();
  if (!identity?.roles.includes("Superadministrador")) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  const { id } = await context.params;
  const report = await prisma.report.findUnique({
    where: { id },
    select: {
      id: true,
      patientId: true,
      therapyPlanId: true,
      approvedAt: true,
      documents: { select: { objectKey: true } },
    },
  });
  if (!report) return NextResponse.json({ error: "Informe no encontrado." }, { status: 404 });

  await prisma.$transaction(async (transaction) => {
    await transaction.document.deleteMany({ where: { reportId: id } });
    await transaction.report.delete({ where: { id } });
    await transaction.auditLog.create({
      data: {
        actorId: identity.id,
        action: "PROGRESS_REPORT_DELETED",
        entity: "Report",
        entityId: id,
        metadata: { patientId: report.patientId, therapyPlanId: report.therapyPlanId, wasApproved: Boolean(report.approvedAt) },
      },
    });
  });

  try {
    await Promise.all(report.documents.map(({ objectKey }) => removePrivateReportFile(objectKey)));
  } catch (error) {
    console.error("No fue posible limpiar todos los archivos del informe eliminado.", error);
    return NextResponse.json({ error: "El informe se eliminó, pero algunos archivos privados no pudieron limpiarse." }, { status: 500 });
  }

  return NextResponse.json({ message: "Informe eliminado." });
}
