import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireAdminAnyPermission } from "@/lib/auth";
import { encodeProfilePhoto } from "@/lib/profile-photo";
import { prisma } from "@/lib/prisma";

const professionalSchema = z.object({
  email: z.string().trim().email().max(150),
  password: z.string().max(200).optional(),
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(120),
  biography: z.string().trim().max(2000),
  specialtyId: z.string().cuid(),
  isPublic: z.enum(["true", "false"]).transform((value) => value === "true"),
}).refine((value) => !value.password || value.password.length >= 12, {
  message: "La contraseña debe tener al menos 12 caracteres.",
  path: ["password"],
});

type ProfessionalRouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: ProfessionalRouteContext) {
  const identity = await requireAdminAnyPermission("specialties.manage", "content.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const { id } = await context.params;
  const parsed = professionalSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password") || undefined,
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    title: formData.get("title"),
    biography: formData.get("biography"),
    specialtyId: formData.get("specialtyId"),
    isPublic: formData.get("isPublic") === "true" ? "true" : "false",
  });
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos del trabajador." }, { status: 422 });

  const photo = await encodeProfilePhoto(formData.get("profilePhoto"));
  if (photo.error) return NextResponse.json({ error: photo.error }, { status: 422 });

  const professional = await prisma.professional.findUnique({ where: { id }, select: { id: true, userId: true } });
  if (!professional) return NextResponse.json({ error: "Trabajador no encontrado." }, { status: 404 });
  if (!professional.userId && !parsed.data.password) {
    return NextResponse.json({ error: "Este trabajador aún no tiene cuenta. Ingresa una contraseña temporal para crearla." }, { status: 422 });
  }

  const email = parsed.data.email.toLowerCase();
  const [existingUser, specialty, workerRole] = await Promise.all([
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
    prisma.specialty.findUnique({ where: { id: parsed.data.specialtyId }, select: { id: true } }),
    prisma.role.findFirst({ where: { name: { in: ["Trabajador", "Terapeuta"] } }, orderBy: { name: "asc" }, select: { id: true } }),
  ]);
  if (existingUser && existingUser.id !== professional.userId) {
    return NextResponse.json({ error: "El correo ya está registrado." }, { status: 409 });
  }
  if (!specialty) return NextResponse.json({ error: "La especialidad seleccionada no existe." }, { status: 404 });
  if (!professional.userId && !workerRole) return NextResponse.json({ error: "El rol Trabajador no está configurado." }, { status: 409 });

  const updateData = {
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    title: parsed.data.title,
    biography: parsed.data.biography || null,
    isPublic: parsed.data.isPublic,
    ...(photo.dataUrl !== undefined ? { profilePhoto: photo.dataUrl } : {}),
    ...(formData.get("removePhoto") === "true" ? { profilePhoto: null } : {}),
  };
  const passwordHash = parsed.data.password ? await hashPassword(parsed.data.password) : undefined;
  const professionalProfile = await prisma.$transaction(async (transaction) => {
    let userId = professional.userId;
    if (userId) {
      await transaction.user.update({
        where: { id: userId },
        data: {
          email,
          ...(passwordHash ? { passwordHash, mustChangePassword: true } : {}),
        },
      });
    } else {
      const user = await transaction.user.create({
        data: {
          email,
          passwordHash: passwordHash!,
          mustChangePassword: true,
          staffCategory: "THERAPIST",
          roles: { create: { roleId: workerRole!.id } },
        },
        select: { id: true },
      });
      userId = user.id;
    }

    await transaction.professional.update({ where: { id }, data: { ...updateData, userId } });
    await transaction.professionalSpecialty.deleteMany({ where: { professionalId: id } });
    await transaction.professionalSpecialty.create({ data: { professionalId: id, specialtyId: specialty.id } });
    await transaction.auditLog.create({ data: { actorId: identity.id, action: "PROFESSIONAL_UPDATED", entity: "Professional", entityId: id, metadata: { email } } });

    return transaction.professional.findUniqueOrThrow({
      where: { id },
      include: {
        user: { select: { email: true } },
        specialties: { include: { specialty: { select: { id: true, name: true } } } },
      },
    });
  });
  return NextResponse.json({
    message: "Trabajador actualizado.",
    professional: { ...professionalProfile, email: professionalProfile.user?.email ?? email },
  });
}

export async function DELETE(_request: Request, context: ProfessionalRouteContext) {
  const identity = await requireAdminAnyPermission("specialties.manage", "content.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  const { id } = await context.params;
  const professional = await prisma.professional.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      _count: { select: { appointments: true, therapyPlans: true, reports: true } },
      user: { select: { _count: { select: { auditLogs: true } } } },
    },
  });
  if (!professional) return NextResponse.json({ error: "Trabajador no encontrado." }, { status: 404 });
  if (professional.userId === identity.id) {
    return NextResponse.json({ error: "No puedes eliminar tu propio perfil de trabajador." }, { status: 409 });
  }

  const linkedRecords = Object.values(professional._count).reduce((total, count) => total + count, 0);
  const auditLogs = professional.user?._count.auditLogs ?? 0;
  if (linkedRecords || auditLogs) {
    return NextResponse.json({
      error: `No se puede eliminar: conserva ${professional._count.appointments} cita(s), ${professional._count.therapyPlans} plan(es), ${professional._count.reports} informe(s) y ${auditLogs} registro(s) de auditoría.`,
    }, { status: 409 });
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.professional.delete({ where: { id } });
    if (professional.userId) await transaction.user.delete({ where: { id: professional.userId } });
    await transaction.auditLog.create({ data: { actorId: identity.id, action: "PROFESSIONAL_DELETED", entity: "Professional", entityId: id } });
  });
  return NextResponse.json({ message: "Trabajador y cuenta asociados eliminados." });
}
