import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const guardianSchema = z.object({ guardianId: z.string().cuid() });

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await getAdminIdentity();
  if (!identity?.roles.includes("Superadministrador")) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const parsed = guardianSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Selecciona un perfil de cliente válido." }, { status: 422 });

  const { id: patientId } = await context.params;
  const [patient, guardian] = await Promise.all([
    prisma.patient.findUnique({ where: { id: patientId }, select: { id: true } }),
    prisma.guardian.findUnique({
      where: { id: parsed.data.guardianId },
      select: {
        id: true,
        user: {
          select: {
            roles: { select: { role: { select: { name: true } } } },
          },
        },
      },
    }),
  ]);
  if (!patient) return NextResponse.json({ error: "Niño no encontrado." }, { status: 404 });
  if (!guardian) return NextResponse.json({ error: "Perfil de padre o madre no encontrado." }, { status: 404 });
  if (guardian.user && !guardian.user.roles.some(({ role }) => role.name === "Cliente" || role.name === "Representante")) {
    return NextResponse.json({ error: "El perfil está vinculado a una cuenta que no tiene el rol Cliente." }, { status: 409 });
  }

  const verifiedAt = new Date();
  await prisma.$transaction(async (transaction) => {
    await transaction.guardianPatientRelationship.upsert({
      where: { guardianId_patientId: { guardianId: guardian.id, patientId } },
      update: { verifiedAt, revokedAt: null },
      create: { guardianId: guardian.id, patientId, verifiedAt },
    });
    await transaction.auditLog.create({
      data: {
        actorId: identity.id,
        action: "PATIENT_GUARDIAN_LINKED",
        entity: "Patient",
        entityId: patientId,
        metadata: { guardianId: guardian.id },
      },
    });
  });

  return NextResponse.json({ message: "Perfil asociado y verificado." });
}
