import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MfaSettings } from "@/components/mfa-settings";
import { WhatsAppSettings } from "@/components/whatsapp-settings";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Seguridad | Administración GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function SecurityPage() {
  const identity = await requireAdminPermission("users.update");
  if (!identity) notFound();
  const setting = await prisma.setting.findUnique({ where: { key: "whatsapp_contact_number" }, select: { value: true } });
  const whatsappNumber = typeof setting?.value === "string" ? setting.value : "593939937996";
  return <section className="admin-content"><header className="admin-page-header"><div><p className="eyebrow">Protección de cuenta</p><h1>Seguridad</h1><p>Autenticación de dos factores y configuración de contacto.</p></div></header><section className="admin-panel mfa-panel"><MfaSettings /></section><section className="admin-panel mfa-panel"><WhatsAppSettings initialNumber={whatsappNumber} /></section></section>;
}
