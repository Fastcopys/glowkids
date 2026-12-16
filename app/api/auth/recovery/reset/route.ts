import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const resetSchema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(12).max(200),
  confirmPassword: z.string().min(12).max(200),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Las contraseñas no coinciden.",
  path: ["confirmPassword"],
});

export async function POST(request: Request) {
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  const parsed = resetSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos enviados." }, { status: 422 });
  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const user = await prisma.user.findFirst({
    where: {
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { gt: new Date() },
    },
    select: { id: true },
  });
  if (!user) return NextResponse.json({ error: "El enlace no es válido o ha expirado." }, { status: 400 });

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(parsed.data.password),
        mustChangePassword: false,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    }),
    prisma.session.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "PASSWORD_RESET",
        entity: "User",
        entityId: user.id,
      },
    }),
  ]);
  return NextResponse.json({ message: "Contraseña actualizada. Ya puedes iniciar sesión." });
}
