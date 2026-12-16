import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireAdminAnyPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encodeProfilePhoto } from "@/lib/profile-photo";

const professionalSchema = z.object({
  email: z.string().trim().email().max(150),
  password: z.string().min(12).max(200),
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(120),
  biography: z.string().trim().max(2000),
  specialtyId: z.string().cuid(),
  isPublic: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export async function POST(request: Request) {
  const identity = await requireAdminAnyPermission("specialties.manage", "content.update");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = professionalSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    title: formData.get("title"),
    biography: formData.get("biography"),
    specialtyId: formData.get("specialtyId"),
    isPublic: formData.get("isPublic") === "true" ? "true" : "false",
  });
  const photo = await encodeProfilePhoto(formData.get("profilePhoto"));
  if (photo.error) return NextResponse.json({ error: photo.error }, { status: 422 });

  if (!parsed.success) {
    return NextResponse.json({ error: "Revisa los datos del trabajador." }, { status: 422 });
  }

  const email = parsed.data.email.toLowerCase();
  const [existingUser, specialty, workerRole] = await Promise.all([
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
    prisma.specialty.findUnique({ where: { id: parsed.data.specialtyId }, select: { id: true } }),
    prisma.role.findFirst({ where: { name: { in: ["Trabajador", "Terapeuta"] } }, orderBy: { name: "asc" }, select: { id: true } }),
  ]);
  if (existingUser) {
    return NextResponse.json({ error: "El correo ya está registrado." }, { status: 409 });
  }
  if (!specialty) {
    return NextResponse.json({ error: "La especialidad seleccionada no existe." }, { status: 404 });
  }
  if (!workerRole) {
    return NextResponse.json({ error: "El rol Trabajador no está configurado. Ejecuta la configuración inicial de roles." }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const professional = await prisma.$transaction(async (transaction) => {
    const user = await transaction.user.create({
      data: {
        email,
        passwordHash,
        mustChangePassword: true,
        staffCategory: "THERAPIST",
        roles: { create: { roleId: workerRole.id } },
      },
      select: { id: true, email: true },
    });
    const created = await transaction.professional.create({
      data: {
        userId: user.id,
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        title: parsed.data.title,
        biography: parsed.data.biography || null,
        profilePhoto: photo.dataUrl ?? null,
        isPublic: parsed.data.isPublic,
        specialties: { create: { specialtyId: specialty.id } },
      },
      include: { specialties: { include: { specialty: { select: { id: true, name: true } } } } },
    });
    await transaction.auditLog.create({
      data: { actorId: identity.id, action: "PROFESSIONAL_CREATED", entity: "Professional", entityId: created.id, metadata: { email } },
    });
    return { ...created, email: user.email };
  });

  return NextResponse.json({ message: "Trabajador creado.", professional }, { status: 201 });
}
