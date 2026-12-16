import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const whatsappSchema = z.object({
  number: z.string().trim().regex(/^\+?[0-9]{8,15}$/),
});

export async function PUT(request: Request) {
  const identity = await requireAdminPermission("users.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const parsed = whatsappSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Ingresa un número internacional válido." }, { status: 422 });

  const number = parsed.data.number.replace(/^\+/, "");
  await prisma.$transaction([
    prisma.setting.upsert({
      where: { key: "whatsapp_contact_number" },
      update: { value: number },
      create: { key: "whatsapp_contact_number", value: number },
    }),
    prisma.auditLog.create({
      data: {
        actorId: identity.id,
        action: "WHATSAPP_NUMBER_UPDATED",
        entity: "Setting",
        entityId: "whatsapp_contact_number",
      },
    }),
  ]);

  return NextResponse.json({ message: "Número de WhatsApp actualizado.", number });
}
