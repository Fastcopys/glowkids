import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PageHero, PageShell } from "@/components/site-chrome";
import { prisma } from "@/lib/prisma";
import { specialtyPageContentSchema } from "@/lib/specialty-content";

export const instant = false;

export const metadata: Metadata = {
  title: "Especialidades | GlowKids",
  description: "Conoce los servicios terapéuticos confirmados de GlowKids.",
};

export default async function EspecialidadesPage() {
  await connection();
  const specialtyRecords = await prisma.specialty.findMany({
    where: { isPublished: true },
    orderBy: { name: "asc" },
  });
  const specialties = specialtyRecords.filter((specialty) =>
    specialtyPageContentSchema.safeParse(specialty).success,
  );

  return (
    <PageShell>
      <PageHero eyebrow="Especialidades" title="Apoyo especializado, diseñado para cada necesidad." description="Los servicios se presentan únicamente cuando han sido confirmados por el equipo profesional." />
      <section className="section">
        <div className="container specialty-list">
          {specialties.map((item) => (
            <article className="specialty-feature" key={item.id}>
              <div>
                <span className="status-chip">Disponible</span>
                <h2>{item.name}</h2>
                <p>{item.description}</p>
              </div>
              <Link className="button" href={`/especialidades/${item.slug}`}>Conocer la especialidad →</Link>
            </article>
          ))}
          {specialties.length === 0 && (
            <div className="pending-card">
              <h2>Estamos preparando nuestras especialidades</h2>
              <p>La información aparecerá aquí una vez completada y publicada por el equipo de GlowKids.</p>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}
