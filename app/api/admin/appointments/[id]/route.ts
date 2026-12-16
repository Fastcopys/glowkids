import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const statusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "RESCHEDULED", "CANCELLED", "ATTENDED", "NO_SHOW"]),
  reason: z.string().trim().max(300).optional(),
  startsAt: z.string().datetime({ local: true }).optional(),
});

export async function PATCH(request: Request, context: RouteContext<"/api/admin/appointments/[id]">) {
  const identity = await requireAdminPermission("appointments.update");
  if (!identity) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const { id } = await context.params;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = statusSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Estado inválido." }, { status: 422 });
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    select: {
      status: true,
      startsAt: true,
      professionalId: true,
      service: { select: { specialtyId: true, durationMin: true } },
    },
  });
  if (!appointment) {
    return NextResponse.json({ error: "Cita no encontrada." }, { status: 404 });
  }

  let startsAt = appointment.startsAt;
  let endsAt = new Date(startsAt.getTime() + appointment.service.durationMin * 60_000);

  if (parsed.data.status === "RESCHEDULED") {
    if (!parsed.data.startsAt) {
      return NextResponse.json({ error: "Indica la nueva fecha y hora." }, { status: 422 });
    }
    startsAt = new Date(`${parsed.data.startsAt}:00-05:00`);
    endsAt = new Date(startsAt.getTime() + appointment.service.durationMin * 60_000);
    const conflict = await prisma.appointment.findFirst({
      where: {
        id: { not: id },
        professionalId: appointment.professionalId,
        status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
      select: { id: true },
    });
    if (conflict) {
      return NextResponse.json({ error: "El trabajador ya tiene una cita en la nueva fecha y hora." }, { status: 409 });
    }
  }

  await prisma.$transaction([
    prisma.appointment.update({
      where: { id },
      data: { status: parsed.data.status, startsAt, endsAt },
    }),
    prisma.appointmentStatusHistory.create({
      data: {
        appointmentId: id,
        status: parsed.data.status,
        changedById: identity.id,
        reason: parsed.data.reason || null,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: identity.id,
        action: "APPOINTMENT_STATUS_CHANGED",
        entity: "Appointment",
        entityId: id,
        metadata: {
          from: appointment.status,
          to: parsed.data.status,
          reason: parsed.data.reason || null,
        },
      },
    }),
    ...(parsed.data.status === "CONFIRMED" || parsed.data.status === "RESCHEDULED"
      ? [prisma.notification.create({
          data: {
            channel: "EMAIL",
            recipient: "ADMIN",
            template: parsed.data.status === "CONFIRMED" ? "APPOINTMENT_CONFIRMED" : "APPOINTMENT_RESCHEDULED",
            status: "PENDING",
          },
        })]
      : []),
  ]);

  return NextResponse.json({ message: "Estado actualizado." });
}
