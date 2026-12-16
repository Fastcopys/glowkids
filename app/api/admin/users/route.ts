import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const userSchema = z.object({
  email: z.string().trim().email().max(150),
  password: z.string().min(12).max(200),
  roleId: z.string().cuid(),
  patientId: z.string().cuid().optional(),
  guardianFirstName: z.string().trim().min(2).max(80).optional(),
  guardianLastName: z.string().trim().min(2).max(80).optional(),
  guardianPhone: z.string().trim().regex(/^\+?[0-9\s()-]{7,20}$/).optional(),
  firstName: z.string().trim().min(2).max(80).optional(),
  lastName: z.string().trim().min(2).max(80).optional(),
  title: z.string().trim().min(2).max(120).optional(),
  specialtyId: z.string().cuid().optional(),
});

export async function POST(request: Request) {
  const identity = await requireAdminPermission("users.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  const parsed = userSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos del usuario." }, { status: 422 });
  const role = await prisma.role.findUnique({ where: { id: parsed.data.roleId }, select: { id: true, name: true } });
  if (!role) return NextResponse.json({ error: "Rol no encontrado." }, { status: 404 });
  const isClientRole = role.name === "Cliente" || role.name === "Representante";
  const isWorkerRole = role.name === "Trabajador" || role.name === "Terapeuta";
  if (isWorkerRole && (!parsed.data.firstName || !parsed.data.lastName || !parsed.data.title || !parsed.data.specialtyId)) {
    return NextResponse.json({ error: "Completa los datos profesionales y selecciona una especialidad." }, { status: 422 });
  }
  if (isClientRole && (!parsed.data.patientId || !parsed.data.guardianFirstName || !parsed.data.guardianLastName || !parsed.data.guardianPhone)) {
    return NextResponse.json({ error: "Selecciona el niño y completa los datos del padre o madre." }, { status: 422 });
  }
  if (!isClientRole && (parsed.data.patientId || parsed.data.guardianFirstName || parsed.data.guardianLastName || parsed.data.guardianPhone)) {
    return NextResponse.json({ error: "Solo las cuentas Cliente pueden vincularse a un niño." }, { status: 422 });
  }
  if (!isWorkerRole && (parsed.data.firstName || parsed.data.lastName || parsed.data.title || parsed.data.specialtyId)) {
    return NextResponse.json({ error: "Los datos profesionales solo aplican a cuentas de Trabajador." }, { status: 422 });
  }
  const email = parsed.data.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email } })) return NextResponse.json({ error: "El correo ya está registrado." }, { status: 409 });
  let user;
  try {
    user = await prisma.$transaction(async (transaction) => {
      const guardian = isClientRole
        ? await transaction.guardian.create({
            data: {
              firstName: parsed.data.guardianFirstName!,
              lastName: parsed.data.guardianLastName!,
              phone: parsed.data.guardianPhone!,
              email,
            },
            select: { id: true },
          })
        : null;
      const created = await transaction.user.create({
        data: {
          email,
          passwordHash: await hashPassword(parsed.data.password),
          mustChangePassword: true,
          roles: { create: { roleId: role.id } },
          ...(guardian ? { guardian: { connect: { id: guardian.id } } } : {}),
        },
        select: { id: true, email: true, status: true, mustChangePassword: true, professional: { select: { id: true } }, guardian: { select: { id: true } }, roles: { select: { role: { select: { id: true, name: true } } } } },
      });
      let professional: { id: string } | null = null;
      if (isWorkerRole) {
        const specialty = await transaction.specialty.findUnique({ where: { id: parsed.data.specialtyId }, select: { id: true } });
        if (!specialty) throw new Error("SPECIALTY_NOT_FOUND");
        professional = await transaction.professional.create({
          data: {
            userId: created.id,
            firstName: parsed.data.firstName!,
            lastName: parsed.data.lastName!,
            title: parsed.data.title!,
            specialties: { create: { specialtyId: specialty.id } },
          },
          select: { id: true },
        });
      }
      if (guardian) {
        const patient = await transaction.patient.findUnique({ where: { id: parsed.data.patientId }, select: { id: true } });
        if (!patient) throw new Error("PATIENT_NOT_FOUND");
        await transaction.guardianPatientRelationship.create({
          data: { guardianId: guardian.id, patientId: patient.id, verifiedAt: new Date() },
        });
      }
      await transaction.auditLog.create({ data: { actorId: identity.id, action: "USER_CREATED", entity: "User", entityId: created.id, metadata: { email, guardianId: guardian?.id, patientId: parsed.data.patientId, specialtyId: parsed.data.specialtyId } } });
      return { ...created, guardian, professional };
    });
  } catch (error) {
    if (error instanceof Error && error.message === "PATIENT_NOT_FOUND") {
      return NextResponse.json({ error: "El niño seleccionado no existe." }, { status: 404 });
    }
    if (error instanceof Error && error.message === "SPECIALTY_NOT_FOUND") {
      return NextResponse.json({ error: "La especialidad seleccionada no existe." }, { status: 404 });
    }
    throw error;
  }
  return NextResponse.json({ message: "Usuario creado.", user }, { status: 201 });
}
