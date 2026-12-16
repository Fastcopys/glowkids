import { NextResponse } from "next/server";
import { getOrCreateAppointmentService } from "@/lib/appointment-service";
import { prisma } from "@/lib/prisma";
import { appointmentRequestSchema } from "@/lib/validation";

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = appointmentRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revisa los datos enviados.", fields: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const { consent, ...formData } = parsed.data;
  const data = {
    specialtyId: formData.specialtyId,
    date: formData.date,
    time: formData.time,
    guardianName: formData.guardianName,
    phone: formData.phone,
    email: formData.email,
  };
  const startsAt = new Date(`${data.date}T${data.time}:00-05:00`);
  if (Number.isNaN(startsAt.getTime()) || startsAt.toISOString().slice(0, 10) !== data.date) {
    return NextResponse.json({ error: "La fecha y hora seleccionadas no son válidas." }, { status: 422 });
  }
  if (startsAt.getTime() <= Date.now()) {
    return NextResponse.json({ error: "La fecha seleccionada debe ser futura." }, { status: 422 });
  }
  const service = await getOrCreateAppointmentService(data.specialtyId);

  if (!service) {
    return NextResponse.json({ error: "La especialidad seleccionada no está disponible." }, { status: 409 });
  }

  const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000);
  try {
    const result = await prisma.$transaction(async (tx) => {
      const guardian = await tx.guardian.create({
        data: {
          firstName: data.guardianName,
          lastName: "",
          phone: data.phone,
          email: data.email || null,
        },
      });

      const appointment = await tx.appointment.create({
        data: {
          guardianId: guardian.id,
          serviceId: service.id,
          startsAt,
          endsAt,
          status: "PENDING",
        },
        select: { id: true, requestToken: true, status: true },
      });

      await tx.consent.create({
        data: {
          subject: appointment.id,
          purpose: "APPOINTMENT_REQUEST",
          accepted: consent,
          sourceIp: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        },
      });

      await tx.notification.create({
        data: {
          channel: data.email ? "EMAIL" : "WHATSAPP",
          recipient: data.email || data.phone,
          template: "APPOINTMENT_REQUEST_RECEIVED",
          status: "PENDING",
        },
      });

      return appointment;
    }, { isolationLevel: "Serializable" });

    return NextResponse.json(
      {
        message: "Solicitud registrada. La cita permanece pendiente hasta recibir confirmación.",
        reference: result.requestToken,
        status: result.status,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("No se pudo registrar la solicitud de cita.", error);
    return NextResponse.json(
      { error: "No fue posible procesar la solicitud. Intenta nuevamente." },
      { status: 500 },
    );
  }
}
