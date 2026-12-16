import { prisma } from "@/lib/prisma";

export async function getOrCreateAppointmentService(specialtyId: string) {
  const existing = await prisma.service.findFirst({
    where: { specialtyId },
    orderBy: { name: "asc" },
    select: { id: true, durationMin: true },
  });
  if (existing) return existing;

  const specialty = await prisma.specialty.findUnique({
    where: { id: specialtyId },
    select: { id: true, name: true },
  });
  if (!specialty) return null;

  return prisma.service.create({
    data: {
      specialtyId,
      name: `${specialty.name} - Sesión`,
      description: `Sesión clínica de ${specialty.name}.`,
      durationMin: 60,
      isPublished: true,
    },
    select: { id: true, durationMin: true },
  });
}
