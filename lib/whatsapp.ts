import { prisma } from "@/lib/prisma";

export const APPOINTMENT_WHATSAPP_HREF = "/api/public/whatsapp/appointment";

const DEFAULT_WHATSAPP_NUMBER = "593939937996";
const APPOINTMENT_REQUEST_MESSAGE =
  "Hola, quisiera solicitar una cita para una evaluación en GlowKids. ¿Podrían ayudarme con la disponibilidad?";

export function buildAppointmentWhatsAppUrl(phoneNumber: string) {
  const normalizedNumber = phoneNumber.replace(/\D/g, "");
  if (!/^\d{8,15}$/.test(normalizedNumber)) {
    throw new Error("El número de WhatsApp configurado no es válido.");
  }

  const url = new URL(`https://wa.me/${normalizedNumber}`);
  url.searchParams.set("text", APPOINTMENT_REQUEST_MESSAGE);
  return url.toString();
}

export async function getAppointmentWhatsAppUrl() {
  const setting = await prisma.setting.findUnique({
    where: { key: "whatsapp_contact_number" },
    select: { value: true },
  });
  const phoneNumber = typeof setting?.value === "string"
    ? setting.value
    : DEFAULT_WHATSAPP_NUMBER;

  return buildAppointmentWhatsAppUrl(phoneNumber);
}
