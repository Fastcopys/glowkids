import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const patientSchema = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function POST(request: Request) {
  const identity = await getAdminIdentity();
  if (!identity?.roles.includes("Superadministrador")) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const parsed = patientSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos del niño." }, { status: 422 });

  const birthDate = new Date(`${parsed.data.birthDate}T12:00:00-05:00`);
  if (Number.isNaN(birthDate.getTime()) || birthDate.toISOString().slice(0, 10) !== parsed.data.birthDate || birthDate > new Date()) {
    return NextResponse.json({ error: "La fecha de nacimiento no es válida." }, { status: 422 });
  }

  const patient = await prisma.$transaction(async (transaction) => {
    const createdPatient = await transaction.patient.create({
      data: { firstName: parsed.data.firstName, lastName: parsed.data.lastName, birthDate },
      select: { id: true },
    });
    await transaction.auditLog.create({
      data: {
        actorId: identity.id,
        action: "PATIENT_CREATED",
        entity: "Patient",
        entityId: createdPatient.id,
      },
    });
    return { id: createdPatient.id };
  });

  return NextResponse.json({ message: "Niño registrado correctamente.", patient }, { status: 201 });
}
