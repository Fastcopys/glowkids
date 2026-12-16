import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { PageHero, PageShell } from "@/components/site-chrome";
import { prisma } from "@/lib/prisma";
import { specialtyPageContentSchema } from "@/lib/specialty-content";
import { APPOINTMENT_WHATSAPP_HREF } from "@/lib/whatsapp";

type SpecialtyPageProps = { params: Promise<{ slug: string }> };

export const instant = false;

async function getPublishedSpecialty(slug: string) {
  await connection();
  const specialty = await prisma.specialty.findUnique({ where: { slug } });
  if (!specialty || !specialty.isPublished) return null;

  const content = specialtyPageContentSchema.safeParse(specialty);
  if (!content.success) return null;
  return { ...specialty, ...content.data };
}

export async function generateMetadata({ params }: SpecialtyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const specialty = await getPublishedSpecialty(slug);
  if (!specialty) return { title: "Especialidad no encontrada | GlowKids" };

  return {
    title: `${specialty.name} | GlowKids`,
    description: specialty.description,
  };
}

export default async function SpecialtyPage({ params }: SpecialtyPageProps) {
  const { slug } = await params;
  const specialty = await getPublishedSpecialty(slug);
  if (!specialty) notFound();

  return (
    <PageShell>
      <PageHero
        eyebrow={specialty.name}
        title={specialty.heroTitle}
        description={specialty.heroDescription}
      >
        <a className="button" href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Solicitar una evaluación</a>
      </PageHero>
      <section className="section">
        <div className="container content-grid">
          <article className="content-main">
            <p className="lead">{specialty.introduction}</p>
            <h2>¿Cuándo acudir?</h2>
            <p>{specialty.whenToConsult}</p>
            <h2>¿Qué incluye la evaluación?</h2>
            <p>{specialty.evaluationDetails}</p>
            <h2>¿Cómo se desarrolla una sesión?</h2>
            <p>{specialty.sessionDetails}</p>
          </article>
          <aside className="note-panel">
            <h2>Información importante</h2>
            <p>{specialty.disclaimer}</p>
          </aside>
        </div>
      </section>
      <section className="section section-tinted">
        <div className="container">
          <div className="section-heading centered">
            <p className="eyebrow">Áreas de intervención</p>
            <h2>Un enfoque adaptado a cada niño</h2>
          </div>
          <div className="area-grid">
            {specialty.areas.map((area, index) => (
              <article key={`${area.title}-${index}`}>
                <h3>{area.title}</h3>
                <p>{area.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container faq-grid">
          <div>
            <p className="eyebrow">Preguntas frecuentes</p>
            <h2>Información para las familias</h2>
          </div>
          <div className="faq-list">
            {specialty.faqs.map((faq, index) => (
              <details key={`${faq.question}-${index}`}>
                <summary>{faq.question}<span>+</span></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
