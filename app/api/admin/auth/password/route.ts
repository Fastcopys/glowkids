import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity, hashPassword, revokeAdminSession, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const passwordSchema = z.object({
  currentPassword: z.string().min(12).max(200),
  newPassword: z.string().min(12).max(200),
  confirmPassword: z.string().min(12).max(200),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Las contraseñas no coinciden.",
  path: ["confirmPassword"],
});

export async function POST(request: Request) {
  const identity = await getAdminIdentity();
  if (!identity) {
    return NextResponse.json({ error: "Sesión no válida." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = passwordSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Revisa los datos ingresados." }, { status: 422 });
  }

  const user = await prisma.user.findUnique({
    where: { id: identity.id },
    select: { passwordHash: true },
  });
  if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    return NextResponse.json({ error: "La contraseña actual no es correcta." }, { status: 401 });
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await prisma.user.update({
    where: { id: identity.id },
    data: { passwordHash, mustChangePassword: false },
  });
  await prisma.auditLog.create({
    data: {
      actorId: identity.id,
      action: "PASSWORD_CHANGED",
      entity: "User",
      entityId: identity.id,
    },
  });
  await revokeAdminSession();

  return NextResponse.json({ message: "Contraseña actualizada." });
}
