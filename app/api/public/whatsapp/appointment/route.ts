import { NextResponse } from "next/server";
import { getAppointmentWhatsAppUrl } from "@/lib/whatsapp";

export async function GET() {
  const appointmentUrl = await getAppointmentWhatsAppUrl();
  return NextResponse.redirect(appointmentUrl);
}
