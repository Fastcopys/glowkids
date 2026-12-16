import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const registrationSchema = z.object({
  eventId: z.string().cuid(),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+?[0-9\s()-]{7,20}$/),
  email: z.union([z.literal(""), z.string().trim().email().max(150)]),
});

export async function POST(request: Request) {
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  const parsed = registrationSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa tus datos." }, { status: 422 });
  const event = await prisma.event.findUnique({ where: { id: parsed.data.eventId }, select: { id: true, isPublished: true, capacity: true, _count: { select: { registrations: true } } } });
  if (!event || !event.isPublished) return NextResponse.json({ error: "El evento no está disponible." }, { status: 404 });
  if (event._count.registrations >= event.capacity) return NextResponse.json({ error: "El evento ha alcanzado su capacidad." }, { status: 409 });
  await prisma.eventRegistration.create({ data: { eventId: event.id, name: parsed.data.name, phone: parsed.data.phone, email: parsed.data.email || null } });
  return NextResponse.json({ message: "Inscripción registrada. El equipo confirmará los detalles." }, { status: 201 });
}
