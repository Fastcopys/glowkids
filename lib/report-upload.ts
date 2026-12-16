import { prisma } from "@/lib/prisma";

export async function getAssignedTherapyPlan(therapyPlanId: string, professionalId: string) {
  return prisma.therapyPlan.findFirst({
    where: { id: therapyPlanId, professionalId },
    select: { id: true, patientId: true },
  });
}

export function isTherapyReportWorker(identity: {
  professionalId?: string;
  roles: string[];
  permissions: string[];
} | null): identity is { professionalId: string; roles: string[]; permissions: string[] } {
  return Boolean(
    identity?.professionalId
    && identity.roles.some((role) => role === "Trabajador" || role === "Terapeuta")
    && identity.permissions.includes("therapy.update"),
  );
}
