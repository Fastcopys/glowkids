import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSession, verifyPassword } from "@/lib/auth";
import { decryptSecret, verifyMfaCode } from "@/lib/mfa";
import { prisma } from "@/lib/prisma";
import { getSessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/session-cookie";

const loginSchema = z.object({
  email: z.string().trim().email().max(150),
  password: z.string().min(12).max(200),
  mfaCode: z.union([z.literal(""), z.string().regex(/^\d{6}$/)]).optional(),
});

function getDestination(
  roles: { role: { name: string; permissions: { permission: { key: string } }[] } }[],
  guardian: { id: string } | null,
  professional: { id: string } | null,
) {
  const roleNames = new Set(roles.map(({ role }) => role.name));
  const permissions = new Set(roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.key)));

  if (guardian && (roleNames.has("Cliente") || roleNames.has("Representante"))) {
    if (permissions.has("family.view")) return "/portal-familias";
    if (permissions.has("family.appointments.view")) return "/portal-familias/citas";
    if (permissions.has("family.documents.view")) return "/portal-familias/documentos";
    if (permissions.has("family.reports.view")) return "/portal-familias/informes";
  }

  if (professional && (roleNames.has("Trabajador") || roleNames.has("Terapeuta"))) {
    if (permissions.has("appointments.view")) return "/portal-terapeutas";
    if (permissions.has("therapy.view")) return "/portal-terapeutas/pacientes";
    return "/portal-terapeutas/perfil";
  }

  const adminRoleNames = ["Superadministrador", "Administrador", "Recepción"];
  const adminSections: [string, string][] = [
    ["dashboard.view", "/admin"],
    ["appointments.view", "/admin/citas"],
    ["specialties.manage", "/admin/especialidades"],
    ["content.update", "/admin/especialidades"],
    ["payments.view", "/admin/pagos"],
    ["content.view", "/admin/eventos"],
    ["audit.view", "/admin/auditoria"],
    ["users.view", "/admin/usuarios"],
    ["users.update", "/admin/seguridad"],
  ];
  if (adminRoleNames.some((name) => roleNames.has(name)) || adminSections.some(([permission]) => permissions.has(permission))) {
    return adminSections.find(([permission]) => permissions.has(permission))?.[1] ?? null;
  }

  return null;
}

export async function handleLogin(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Datos de acceso inválidos." }, { status: 422 });

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    select: {
      id: true,
      passwordHash: true,
      status: true,
      failedLoginAttempts: true,
      lockedUntil: true,
      mfaEnabled: true,
      mfaSecretEncrypted: true,
      guardian: { select: { id: true } },
      professional: { select: { id: true } },
      roles: {
        select: {
          role: {
            select: {
              name: true,
              permissions: { select: { permission: { select: { key: true } } } },
            },
          },
        },
      },
    },
  });

  if (!user || user.status !== "ACTIVE" || (user.lockedUntil && user.lockedUntil > new Date())) {
    return NextResponse.json({ error: "Credenciales inválidas." }, { status: 401 });
  }

  if (!(await verifyPassword(parsed.data.password, user.passwordHash))) {
    const attempts = user.failedLoginAttempts + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: attempts, lockedUntil: attempts >= 5 ? new Date(Date.now() + 15 * 60_000) : null },
    });
    return NextResponse.json({ error: "Credenciales inválidas." }, { status: 401 });
  }

  const destination = getDestination(user.roles, user.guardian, user.professional);
  if (!destination) {
    return NextResponse.json({ error: "Tu cuenta no tiene un portal habilitado. Contacta al administrador." }, { status: 403 });
  }

  if (user.mfaEnabled && (!parsed.data.mfaCode || !user.mfaSecretEncrypted || !verifyMfaCode(decryptSecret(user.mfaSecretEncrypted), parsed.data.mfaCode))) {
    return NextResponse.json({ error: "Código MFA requerido.", mfaRequired: true }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginAttempts: 0, lockedUntil: null },
  });
  const session = await createAdminSession(user.id);
  const response = NextResponse.json({ message: "Sesión iniciada.", destination });
  response.cookies.set(
    SESSION_COOKIE_NAME,
    session.token,
    getSessionCookieOptions(request.url, session.expiresAt, request.headers.get("origin")),
  );
  return response;
}
