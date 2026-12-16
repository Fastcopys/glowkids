import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const paymentSchema = z.object({
  patientId: z.string().cuid(),
  packageId: z.union([z.literal(""), z.string().cuid()]),
  amountUsd: z.coerce.number().positive().max(100000),
  method: z.enum(["TRANSFERENCIA", "EFECTIVO", "POS"]),
  reference: z.union([z.literal(""), z.string().trim().max(100)]),
});

export async function POST(request: Request) {
  const identity = await requireAdminPermission("payments.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const parsed = paymentSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos del pago." }, { status: 422 });

  const patient = await prisma.patient.findUnique({ where: { id: parsed.data.patientId }, select: { id: true } });
  if (!patient) return NextResponse.json({ error: "Paciente no encontrado." }, { status: 404 });

  const payment = await prisma.payment.create({
    data: {
      patientId: parsed.data.patientId,
      packageId: parsed.data.packageId || null,
      amountUsd: parsed.data.amountUsd,
      method: parsed.data.method,
      reference: parsed.data.reference || null,
      status: "PENDING",
    },
    include: { patient: { select: { firstName: true, lastName: true } } },
  });
  await prisma.auditLog.create({
    data: {
      actorId: identity.id,
      action: "PAYMENT_RECORDED",
      entity: "Payment",
      entityId: payment.id,
      metadata: { amountUsd: parsed.data.amountUsd, method: parsed.data.method },
    },
  });

  return NextResponse.json({ message: "Pago registrado.", payment }, { status: 201 });
}
