import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const statusSchema = z.object({ status: z.enum(["PENDING", "PAID", "REFUNDED", "CANCELLED"]) });

export async function PATCH(request: Request, context: RouteContext<"/api/admin/payments/[id]">) {
  const identity = await requireAdminPermission("payments.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const parsed = statusSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Estado inválido." }, { status: 422 });
  const { id } = await context.params;
  const payment = await prisma.payment.findUnique({ where: { id }, select: { status: true } });
  if (!payment) return NextResponse.json({ error: "Pago no encontrado." }, { status: 404 });

  await prisma.$transaction([
    prisma.payment.update({
      where: { id },
      data: { status: parsed.data.status, paidAt: parsed.data.status === "PAID" ? new Date() : null },
    }),
    prisma.auditLog.create({
      data: {
        actorId: identity.id,
        action: "PAYMENT_STATUS_CHANGED",
        entity: "Payment",
        entityId: id,
        metadata: { from: payment.status, to: parsed.data.status },
      },
    }),
  ]);
  return NextResponse.json({ message: "Estado actualizado." });
}
