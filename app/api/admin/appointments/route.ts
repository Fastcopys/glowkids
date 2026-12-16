import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth";
import { getOrCreateAppointmentService } from "@/lib/appointment-service";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  specialtyId: z.string().cuid(),
  professionalId: z.string().cuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  patientId: z.string().cuid(),
});

export async function POST(request: Request) {
  const identity = await requireAdminPermission("appointments.create");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = createSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos de la cita." }, { status: 422 });

  const startsAt = new Date(`${parsed.data.date}T${parsed.data.time}:00-05:00`);
  if (Number.isNaN(startsAt.getTime()) || startsAt.toISOString().slice(0, 10) !== parsed.data.date) {
    return NextResponse.json({ error: "La fecha y hora seleccionadas no son válidas." }, { status: 422 });
  }
  if (startsAt.getTime() <= Date.now()) {
    return NextResponse.json({ error: "La fecha seleccionada debe ser futura." }, { status: 422 });
  }

  const service = await getOrCreateAppointmentService(parsed.data.specialtyId);
  if (!service) return NextResponse.json({ error: "La especialidad seleccionada no está disponible." }, { status: 409 });

  const professional = await prisma.professional.findUnique({
    where: { id: parsed.data.professionalId },
    select: {
      id: true,
      user: { select: { status: true, roles: { select: { role: { select: { name: true } } } } } },
      specialties: { where: { specialtyId: parsed.data.specialtyId }, select: { specialtyId: true } },
    },
  });
  if (!professional || professional.user?.status !== "ACTIVE" || !professional.user.roles.some(({ role }) => role.name === "Trabajador" || role.name === "Terapeuta")) {
    return NextResponse.json({ error: "Selecciona un trabajador activo." }, { status: 422 });
  }
  if (!professional.specialties.length) {
    return NextResponse.json({ error: "El trabajador seleccionado no pertenece a esta especialidad." }, { status: 422 });
  }

  const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000);
  const conflict = await prisma.appointment.findFirst({
    where: {
      professionalId: professional.id,
      status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] },
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt },
    },
    select: { id: true },
  });
  if (conflict) return NextResponse.json({ error: "El trabajador ya tiene una cita en esa fecha y hora." }, { status: 409 });

  const patient = await prisma.patient.findUnique({
    where: { id: parsed.data.patientId },
    select: {
      id: true,
      guardians: {
        where: { verifiedAt: { not: null }, revokedAt: null },
        orderBy: { verifiedAt: "asc" },
        take: 1,
        select: { guardianId: true },
      },
    },
  });
  if (!patient) return NextResponse.json({ error: "El paciente seleccionado no existe." }, { status: 404 });
  const guardianId = patient.guardians[0]?.guardianId;
  if (!guardianId) return NextResponse.json({ error: "El paciente debe tener un padre o madre asociado y verificado." }, { status: 409 });

  try {
    const appointment = await prisma.$transaction(async (tx) => {
      const concurrentConflict = await tx.appointment.findFirst({
        where: {
          professionalId: professional.id,
          status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
        select: { id: true },
      });
      if (concurrentConflict) throw new Error("SLOT_UNAVAILABLE");

      const created = await tx.appointment.create({
        data: {
          patientId: patient.id,
          guardianId,
          professionalId: professional.id,
          serviceId: service.id,
          startsAt,
          endsAt,
          status: "CONFIRMED",
        },
        select: { id: true, requestToken: true },
      });
      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: created.id,
          status: "CONFIRMED",
          changedById: identity.id,
          reason: "Cita creada por recepción.",
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: identity.id,
          action: "APPOINTMENT_CREATED",
          entity: "Appointment",
          entityId: created.id,
          metadata: { patientId: patient.id, guardianId, professionalId: professional.id, startsAt: startsAt.toISOString() },
        },
      });
      return created;
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ message: "Cita creada y confirmada.", reference: appointment.requestToken }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "SLOT_UNAVAILABLE") {
      return NextResponse.json({ error: "El horario fue ocupado mientras se procesaba la solicitud." }, { status: 409 });
    }
    console.error("No se pudo crear la cita.", error);
    return NextResponse.json({ error: "No fue posible crear la cita." }, { status: 500 });
  }
}
