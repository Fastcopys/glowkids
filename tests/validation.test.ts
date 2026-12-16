import { describe, expect, it } from "vitest";
import { appointmentRequestSchema } from "@/lib/validation";

describe("appointmentRequestSchema", () => {
  it("requires a valid specialty and manual date and time", () => {
    const result = appointmentRequestSchema.safeParse({
      specialtyId: "cm1234567890123456789012",
      date: "2027-01-10",
      time: "10:00",
      guardianName: "Ana Pérez",
      phone: "0991234567",
      email: "",
      consent: true,
      honeypot: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects consent omitted", () => {
    const result = appointmentRequestSchema.safeParse({
      specialtyId: "cm1234567890123456789012",
      date: "2027-01-10",
      time: "10:00",
      guardianName: "Ana Pérez",
      phone: "0991234567",
      email: "",
      consent: false,
      honeypot: "",
    });
    expect(result.success).toBe(false);
  });
});
