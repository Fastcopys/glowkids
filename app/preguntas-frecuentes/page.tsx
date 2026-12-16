import type { Metadata } from "next";
import { PageHero, PageShell } from "@/components/site-chrome";
import { faqItems } from "@/lib/public-site-content";
import { APPOINTMENT_WHATSAPP_HREF } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Preguntas frecuentes | GlowKids",
  description: "Respuestas generales sobre evaluaciones y terapia de lenguaje infantil.",
};

export default function PreguntasFrecuentesPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Preguntas frecuentes"
        title="Información clara para dar el primer paso."
        description="Resolvemos algunas dudas habituales sobre la evaluación y el acompañamiento terapéutico."
      />
      <section className="section">
        <div className="container faq-page-grid">
          <div className="faq-list">
            {faqItems.map(({ question, answer }) => (
              <details key={question}>
                <summary>{question}<span>+</span></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
          <aside className="faq-page-note">
            <p className="eyebrow">Cada niño es diferente</p>
            <h2>La orientación general no reemplaza una evaluación profesional.</h2>
            <p>La frecuencia y duración del proceso se definen de forma individual y se confirman con el equipo.</p>
            <a className="button" href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Solicitar una evaluación</a>
          </aside>
        </div>
      </section>
    </PageShell>
  );
}
