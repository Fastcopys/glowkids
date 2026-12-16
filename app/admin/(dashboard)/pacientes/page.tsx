import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PatientManager } from "@/components/patient-manager";
import { getAdminIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Pacientes y planes | Administración GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function PatientsPage() {
  const identity = await getAdminIdentity();
  if (!identity?.roles.includes("Superadministrador")) notFound();

  const [guardians, professionals, pendingWorkers, specialties, patients] = await Promise.all([
    prisma.guardian.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        user: { select: { email: true, roles: { select: { role: { select: { name: true } } } } } },
      },
    }),
    prisma.professional.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        user: { select: { status: true, roles: { select: { role: { select: { name: true } } } } } },
      },
    }),
    prisma.user.findMany({
      where: {
        professional: null,
        status: "ACTIVE",
        roles: { some: { role: { name: { in: ["Trabajador", "Terapeuta"] } } } },
      },
      orderBy: { email: "asc" },
      select: { id: true, email: true },
    }),
    prisma.specialty.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.patient.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      take: 200,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        birthDate: true,
        guardians: {
          where: { verifiedAt: { not: null }, revokedAt: null },
          select: { guardian: { select: { firstName: true, lastName: true } } },
        },
        therapyPlans: {
          select: { id: true, title: true, status: true, professionalId: true, professional: { select: { firstName: true, lastName: true } } },
        },
      },
    }),
  ]);
  const eligibleGuardians = guardians
    .filter((guardian) => !guardian.user || guardian.user.roles.some(({ role }) => role.name === "Cliente" || role.name === "Representante"))
    .map(({ user, ...guardian }) => ({ ...guardian, accountEmail: user?.email ?? null }));
  const eligibleProfessionals = professionals
    .filter((professional) => professional.user?.status === "ACTIVE" && professional.user.roles.some(({ role }) => role.name === "Trabajador" || role.name === "Terapeuta"))
    .map(({ id, firstName, lastName }) => ({ id, name: `${firstName} ${lastName}`.trim() }));

  return (
    <section className="admin-content">
      <header className="admin-page-header"><div><p className="eyebrow">Atención clínica</p><h1>Pacientes y terapias</h1><p>Registra al niño y después asigna las terapias y trabajadores que correspondan.</p></div></header>
      <PatientManager
        guardians={eligibleGuardians}
        professionals={eligibleProfessionals}
        pendingWorkers={pendingWorkers}
        specialties={specialties}
        patients={patients.map((patient) => ({
          ...patient,
          birthDate: patient.birthDate.toISOString(),
          guardians: patient.guardians.map(({ guardian }) => `${guardian.firstName} ${guardian.lastName}`.trim()),
          therapyPlans: patient.therapyPlans.map((plan) => ({ ...plan, professionalName: `${plan.professional.firstName} ${plan.professional.lastName}`.trim() })),
        }))}
      />
    </section>
  );
}
