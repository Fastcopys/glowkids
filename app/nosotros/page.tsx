import type { Metadata } from "next";
import { PageHero, PageShell } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Nosotros | GlowKids",
  description: "Conoce la filosofía, misión y compromiso de GlowKids con el desarrollo infantil.",
};

export default function NosotrosPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Nuestra esencia"
        title="Cuidar el desarrollo también significa escuchar a la familia."
        description="GlowKids nace para crear un entorno profesional, cálido y seguro donde cada niño pueda avanzar desde sus fortalezas."
      />
      <section className="section">
        <div className="container content-grid">
          <article className="content-main">
            <p className="lead">Creemos que el acompañamiento terapéutico debe ser claro, respetuoso y significativo para toda la familia.</p>
            <h2>Quiénes somos</h2>
            <p>Somos un centro dedicado a la atención terapéutica y al desarrollo infantil en Guayaquil. Nuestro trabajo combina observación responsable, intervención especializada y participación familiar.</p>
            <h2>Nuestra filosofía</h2>
            <p>La atención se diseña a partir de las necesidades individuales. No comparamos, no prometemos resultados garantizados y no reducimos a los niños a una etiqueta: acompañamos sus procesos con respeto y evidencia.</p>
            <h2>Compromiso con las familias</h2>
            <p>Informamos con lenguaje comprensible, compartimos objetivos y ofrecemos orientación práctica para que el progreso tenga sentido dentro de la rutina cotidiana.</p>
          </article>
          <aside className="values-panel">
            <h2>Nuestros valores</h2>
            {["Respeto por el ritmo", "Cercanía humana", "Profesionalismo", "Trabajo colaborativo", "Privacidad y seguridad"].map((value) => (
              <div key={value}><span>✓</span>{value}</div>
            ))}
          </aside>
        </div>
      </section>
      <section className="section section-tinted">
        <div className="container mission-grid">
          <article><p className="eyebrow">Misión</p><h2>Acompañar con propósito</h2><p>Brindar atención terapéutica especializada y personalizada, promoviendo habilidades funcionales y fortaleciendo la participación familiar.</p></article>
          <article><p className="eyebrow">Visión</p><h2>Crecimiento con confianza</h2><p>Consolidarnos como un referente humano y profesional en el desarrollo infantil, con procesos transparentes y preparación para crecer responsablemente.</p></article>
        </div>
      </section>
    </PageShell>
  );
}
