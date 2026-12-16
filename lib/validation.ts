import { z } from "zod";

const phonePattern = /^\+?[0-9\s()-]{7,20}$/;

export const appointmentRequestSchema = z.object({
  specialtyId: z.string().cuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  guardianName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(phonePattern, "Ingresa un teléfono válido"),
  email: z.union([z.literal(""), z.string().trim().email().max(150)]),
  consent: z.literal(true),
  honeypot: z.string().max(0).optional(),
});
