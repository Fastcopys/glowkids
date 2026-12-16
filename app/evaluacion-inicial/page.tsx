import type { Metadata } from "next";
import { PageHero, PageShell } from "@/components/site-chrome";
import { processSteps } from "@/lib/public-site-content";
import { APPOINTMENT_WHATSAPP_HREF } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Evaluación inicial | GlowKids",
  description: "Conoce las etapas de evaluación y acompañamiento terapéutico de GlowKids.",
};

export default function EvaluacionInicialPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Nuestro método"
        title="Un proceso claro, construido junto a tu familia."
        description="Cada evaluación busca comprender las fortalezas y necesidades de tu hijo para orientar los siguientes pasos con cuidado y transparencia."
      />
      <section className="section">
        <div className="container">
          <div className="section-heading centered">
            <p className="eyebrow">Paso a paso</p>
            <h2>Así acompañamos cada proceso</h2>
            <p>Los tiempos y recomendaciones se ajustan a cada niño; no prometemos resultados ni usamos fórmulas únicas.</p>
          </div>
          <div className="evaluation-steps">
            {processSteps.map((step) => (
              <article className="evaluation-step" key={step.number}>
                <span>{step.number}</span>
                <div>
                  <h2>{step.title}</h2>
                  <p>{step.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section section-tinted">
        <div className="container preparation-grid">
          <article>
            <p className="eyebrow">Antes de venir</p>
            <h2>¿Qué puedes traer?</h2>
            <ul>
              <li>Informes o evaluaciones previas, si existen.</li>
              <li>Una lista de tus dudas y de lo que has observado.</li>
              <li>Información de la escuela que consideres útil.</li>
            </ul>
          </article>
          <article>
            <p className="eyebrow">Con tranquilidad</p>
            <h2>¿Cómo preparar a tu hijo?</h2>
            <ul>
              <li>Cuéntale que conocerá a alguien que juega y conversa con niños.</li>
              <li>Evita presentarlo como un examen o una prueba.</li>
              <li>Procura que llegue descansado y con tiempo para conocer el espacio.</li>
            </ul>
          </article>
        </div>
      </section>
      <section className="section">
        <div className="container next-step-banner">
          <div>
            <p className="eyebrow">¿Listos para empezar?</p>
            <h2>Agenda una evaluación inicial.</h2>
          </div>
          <a className="button" href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Ir a la agenda</a>
        </div>
      </section>
    </PageShell>
  );
}
