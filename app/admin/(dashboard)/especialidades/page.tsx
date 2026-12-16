import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpecialtyManager } from "@/components/specialty-manager";
import { requireAdminAnyPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  specialtyDraftAreaListSchema,
  specialtyDraftFaqListSchema,
  specialtyPageContentSchema,
} from "@/lib/specialty-content";

export const metadata: Metadata = { title: "Especialidades | Administración GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminSpecialtiesPage() {
  const identity = await requireAdminAnyPermission("specialties.manage", "content.update");
  if (!identity) notFound();

  const [specialtyRecords, professionals] = await Promise.all([
    prisma.specialty.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        description: true,
        heroTitle: true,
        heroDescription: true,
        introduction: true,
        whenToConsult: true,
        evaluationDetails: true,
        sessionDetails: true,
        disclaimer: true,
        areas: true,
        faqs: true,
        isPublished: true,
      },
    }),
    prisma.professional.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        title: true,
        biography: true,
        profilePhoto: true,
        isPublic: true,
        user: { select: { email: true } },
        specialties: { select: { specialty: { select: { id: true, name: true } } } },
      },
    }),
  ]);
  const specialties = specialtyRecords.map((specialty) => ({
    ...specialty,
    areas: specialtyDraftAreaListSchema.parse(specialty.areas),
    faqs: specialtyDraftFaqListSchema.parse(specialty.faqs),
    pageComplete: specialtyPageContentSchema.safeParse(specialty).success,
  }));

  return (
    <section className="admin-content">
      <header className="admin-page-header">
        <div><p className="eyebrow">Equipo clínico</p><h1>Especialidades</h1><p>Completa la información pública de cada especialidad y administra las cuentas de trabajadores.</p></div>
      </header>
      <SpecialtyManager
        initialSpecialties={specialties}
        initialProfessionals={professionals.map((professional) => ({
          ...professional,
          email: professional.user?.email ?? "Sin cuenta",
        }))}
      />
    </section>
  );
}
