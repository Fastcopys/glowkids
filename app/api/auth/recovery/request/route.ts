import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getEmailTransport } from "@/lib/email";
import { prisma } from "@/lib/prisma";

const requestSchema = z.object({ email: z.string().trim().email().max(150) });

export async function POST(request: Request) {
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  const parsed = requestSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Correo inválido." }, { status: 422 });

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    select: { id: true, email: true },
  });

  if (user) {
    const transport = getEmailTransport();
    if (!transport) {
      return NextResponse.json({ error: "El correo de recuperación no está configurado." }, { status: 503 });
    }
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 30 * 60_000);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetTokenHash: createHash("sha256").update(token).digest("hex"),
        resetTokenExpiresAt: expiresAt,
      },
    });
    const resetUrl = new URL("/admin/restablecer", process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
    resetUrl.searchParams.set("token", token);
    await transport.sendMail({
      from: process.env.SMTP_FROM ?? process.env.SMTP_USER,
      to: user.email,
      subject: "Restablecer contraseña · GlowKids",
      text: `Usa este enlace durante los próximos 30 minutos: ${resetUrl.toString()}`,
      html: `<p>Usa este enlace durante los próximos 30 minutos:</p><p><a href="${resetUrl.toString()}">Restablecer contraseña</a></p>`,
    });
  }

  return NextResponse.json({ message: "Si el correo está registrado, recibirás instrucciones." });
}
