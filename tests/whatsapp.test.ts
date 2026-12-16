import { describe, expect, it } from "vitest";
import { buildAppointmentWhatsAppUrl } from "@/lib/whatsapp";

describe("appointment WhatsApp URL", () => {
  it("uses the configured number and encodes the appointment request", () => {
    const url = new URL(buildAppointmentWhatsAppUrl("+593 99 123 4567"));

    expect(url.hostname).toBe("wa.me");
    expect(url.pathname).toBe("/593991234567");
    expect(url.searchParams.get("text")).toBe(
      "Hola, quisiera solicitar una cita para una evaluación en GlowKids. ¿Podrían ayudarme con la disponibilidad?",
    );
  });

  it("rejects an invalid configured number", () => {
    expect(() => buildAppointmentWhatsAppUrl("123")).toThrow(
      "El número de WhatsApp configurado no es válido.",
    );
  });
});
