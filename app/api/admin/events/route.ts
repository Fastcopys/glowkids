import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const eventSchema = z.object({
  name: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(2000),
  startsAt: z.string().datetime({ local: true }),
  capacity: z.coerce.number().int().min(1).max(10000),
  priceUsd: z.union([z.literal(""), z.coerce.number().min(0).max(100000)]),
  isPublished: z.union([z.literal("true"), z.literal("false"), z.boolean()]).optional(),
});

export async function POST(request: Request) {
  const identity = await requireAdminPermission("content.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  const parsed = eventSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos del evento." }, { status: 422 });
  const startsAt = new Date(`${parsed.data.startsAt}:00-05:00`);
  if (startsAt.getTime() <= Date.now()) return NextResponse.json({ error: "La fecha del evento debe ser futura." }, { status: 422 });
  const slug = parsed.data.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const event = await prisma.event.create({
    data: {
      slug: `${slug}-${Date.now().toString(36)}`,
      name: parsed.data.name,
      description: parsed.data.description,
      startsAt,
      capacity: parsed.data.capacity,
      priceUsd: parsed.data.priceUsd === "" ? null : parsed.data.priceUsd,
      isPublished: parsed.data.isPublished === true || parsed.data.isPublished === "true",
    },
    include: { _count: { select: { registrations: true } } },
  });
  await prisma.auditLog.create({ data: { actorId: identity.id, action: "EVENT_CREATED", entity: "Event", entityId: event.id } });
  return NextResponse.json({ message: "Evento creado.", event }, { status: 201 });
}
