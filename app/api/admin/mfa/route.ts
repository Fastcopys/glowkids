import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity } from "@/lib/auth";
import { createMfaSecret, decryptSecret, encryptSecret, verifyMfaCode } from "@/lib/mfa";
import { prisma } from "@/lib/prisma";

const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/) });

export async function GET() {
  const identity = await getAdminIdentity();
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: identity.id }, select: { email: true, mfaEnabled: true } });
  if (!user) return NextResponse.json({ error: "Usuario no encontrado." }, { status: 404 });
  if (user.mfaEnabled) return NextResponse.json({ enabled: true });
  try {
    const setup = createMfaSecret(user.email);
    return NextResponse.json({ enabled: false, secret: setup.secret, uri: setup.uri });
  } catch (error) {
    console.error("No fue posible preparar MFA.", error);
    return NextResponse.json({ error: "MFA no está configurado en el servidor." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const identity = await getAdminIdentity();
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  const parsed = codeSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Código inválido." }, { status: 422 });
  const user = await prisma.user.findUnique({ where: { id: identity.id }, select: { mfaSecretEncrypted: true } });
  if (!user?.mfaSecretEncrypted) return NextResponse.json({ error: "Inicia la configuración MFA." }, { status: 409 });
  const secret = decryptSecret(user.mfaSecretEncrypted);
  if (!verifyMfaCode(secret, parsed.data.code)) return NextResponse.json({ error: "Código MFA incorrecto." }, { status: 401 });
  await prisma.user.update({ where: { id: identity.id }, data: { mfaEnabled: true } });
  await prisma.auditLog.create({ data: { actorId: identity.id, action: "MFA_ENABLED", entity: "User", entityId: identity.id } });
  return NextResponse.json({ message: "MFA activado." });
}

export async function PUT(request: Request) {
  const identity = await getAdminIdentity();
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  const parsed = z.object({ secret: z.string().min(20).max(200) }).safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Secreto inválido." }, { status: 422 });
  await prisma.user.update({ where: { id: identity.id }, data: { mfaSecretEncrypted: encryptSecret(parsed.data.secret), mfaEnabled: false } });
  return NextResponse.json({ message: "Secreto preparado." });
}
