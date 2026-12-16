import Image from "next/image";
import Link from "next/link";
import type { SVGProps } from "react";
import { connection } from "next/server";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { faqItems, processSteps } from "@/lib/public-site-content";
import { prisma } from "@/lib/prisma";
import { specialtyPageContentSchema } from "@/lib/specialty-content";
import { APPOINTMENT_WHATSAPP_HREF } from "@/lib/whatsapp";

export const instant = false;

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      {...props}
    >
      {children}
    </svg>
  );
}

const SparkIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M12 3c.7 4.3 2.7 6.3 7 7-4.3.7-6.3 2.7-7 7-.7-4.3-2.7-6.3-7-7 4.3-.7 6.3-2.7 7-7Z" />
    <path d="M19 16c.3 1.7 1.3 2.7 3 3-1.7.3-2.7 1.3-3 3-.3-1.7-1.3-2.7-3-3 1.7-.3 2.7-1.3 3-3Z" />
  </Icon>
);

const SpeechIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.6 9.6 0 0 1-4-.9L3 21l1.8-4.5A8.5 8.5 0 1 1 21 11.5Z" />
    <path d="M8 11h.01M12 11h.01M16 11h.01" />
  </Icon>
);

const HeartIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
  </Icon>
);

const ArrowIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
);

const CheckIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="m5 12 4 4L19 6" />
  </Icon>
);

const serviceIcons = [SpeechIcon, SparkIcon, HeartIcon] as const;
const serviceTones = ["lavender", "yellow", "mint"] as const;

export default async function Home() {
  await connection();
  const specialtyRecords = await prisma.specialty.findMany({
    where: { isPublished: true },
    orderBy: { name: "asc" },
  });
  const specialties = specialtyRecords.filter((specialty) =>
    specialtyPageContentSchema.safeParse(specialty).success,
  );

  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      <SiteHeader />

      <main id="contenido">
        <section className="hero" id="inicio">
          <div className="hero-shape hero-shape-one" />
          <div className="hero-shape hero-shape-two" />
          <div className="container hero-grid">
            <div className="hero-copy reveal">
              <p className="eyebrow hero-location"><span className="location-dot" /> Romería Plaza · Guayaquil</p>
              <h1>
                Cada pequeño paso,
                <span>un gran logro.</span>
              </h1>
              <p className="hero-lead">
                Acompañamos el desarrollo de tu hijo mediante una atención terapéutica
                especializada, personalizada y cercana, respetando su ritmo y fortaleciendo
                sus habilidades.
              </p>
              <div className="hero-actions">
                <a className="button" href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">
                  Agenda una evaluación <ArrowIcon />
                </a>
                <Link className="text-link" href="/especialidades">
                  Conoce nuestros servicios <span>↓</span>
                </Link>
              </div>
              <div className="hero-highlights">
                <span>Atención individualizada</span>
                <span>Acompañamiento familiar</span>
                <span>A su propio ritmo</span>
              </div>
            </div>

            <div className="hero-art reveal">
              <div className="hero-photo-frame">
                <Image
                  src="/hero.webp"
                  alt="Profesional acompañando a un niño durante una actividad de juego"
                  fill
                  priority
                  sizes="(min-width: 1200px) 42vw, 100vw"
                />
              </div>
              <div className="hero-photo-caption">
                <span><HeartIcon /></span>
                <p><strong>Comunicar, jugar, aprender</strong><br />Cada encuentro parte de sus fortalezas.</p>
              </div>
            </div>
          </div>
          <div className="hero-wave" aria-hidden="true" />
        </section>

        <section className="trust-strip" aria-label="Valores de GlowKids">
          <div className="container trust-grid">
            {[
              ["Atención individualizada", "Cada proceso comienza con escuchar."],
              ["Profesionales especializados", "Cuidado responsable y basado en evidencia."],
              ["Acompañamiento familiar", "La familia participa en cada etapa."],
              ["Respeto por su ritmo", "Sin comparaciones ni expectativas rígidas."],
            ].map(([title, copy]) => (
              <div className="trust-item" key={title}>
                <span><CheckIcon /></span>
                <p><strong>{title}</strong>{copy}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="nosotros">
          <div className="container intro-grid">
            <div>
              <p className="eyebrow">Nuestra esencia</p>
              <h2>Un acompañamiento que entiende, escucha y transforma.</h2>
            </div>
            <div className="intro-copy">
              <p>
                En GlowKids creemos que el desarrollo infantil se construye desde la
                confianza, la observación cuidadosa y la participación activa de la familia.
              </p>
              <p>
                Nuestro enfoque une conocimiento profesional y calidez humana para crear
                experiencias terapéuticas significativas, respetando las fortalezas y el
                ritmo de cada niño.
              </p>
              <a className="text-link" href="/nosotros">Conoce nuestra forma de acompañar <ArrowIcon /></a>
            </div>
          </div>
        </section>

        <section className="section section-tinted" id="especialidades">
          <div className="container">
            <div className="section-heading centered">
              <p className="eyebrow">Especialidades</p>
              <h2>Apoyo especializado para cada etapa</h2>
              <p>Servicios pensados desde las necesidades reales de los niños y sus familias.</p>
            </div>
            <div className="service-grid">
              {specialties.map((specialty, index) => {
                const ServiceIcon = serviceIcons[index % serviceIcons.length];
                const tone = serviceTones[index % serviceTones.length];
                return (
                <article className={`service-card ${tone}`} key={specialty.id}>
                  <div className="service-icon"><ServiceIcon /></div>
                  <h3>{specialty.name}</h3>
                  <p>{specialty.description}</p>
                  <Link href={`/especialidades/${specialty.slug}`} aria-label={`Conocer más sobre ${specialty.name}`}>
                    Conocer más <ArrowIcon />
                  </Link>
                </article>
                );
              })}
            </div>
            <p className="availability-note">
              {specialties.length
                ? "Cada recomendación parte de escuchar a la familia y conocer las necesidades del niño."
                : "Estamos preparando la información de nuestras especialidades. Vuelve pronto para conocerlas."}
            </p>
          </div>
        </section>

        <section className="section guidance-section">
          <div className="container guidance-grid">
            <div className="guidance-card">
              <span className="guidance-icon"><SpeechIcon /></span>
              <p className="eyebrow">Orientación para familias</p>
              <h2>¿Tienes dudas sobre el desarrollo de tu hijo?</h2>
              <p>
                Algunas situaciones pueden generar inquietudes y motivar una consulta
                profesional. Una evaluación permite comprenderlas con contexto.
              </p>
              <a className="button" href="/orientador">
                Solicitar orientación profesional <ArrowIcon />
              </a>
              <small>Estas situaciones no constituyen un diagnóstico.</small>
            </div>
            <div className="questions-list">
              {[
                "Dificultades para comunicarse.",
                "Lenguaje difícil de comprender.",
                "Dificultades para expresar necesidades.",
                "Dificultades para comprender instrucciones.",
                "Problemas para pronunciar algunos sonidos.",
                "Dificultades para interactuar con otras personas.",
                "Inquietudes generales sobre el desarrollo.",
              ].map((item) => (
                <div key={item}><span><CheckIcon /></span>{item}</div>
              ))}
            </div>
          </div>
        </section>

        <section className="section process-section" id="metodo">
          <div className="container">
            <div className="section-heading centered">
              <p className="eyebrow">Nuestro proceso</p>
              <h2>Así acompañamos cada pequeño logro</h2>
              <p>Un camino claro, colaborativo y construido alrededor de tu familia.</p>
            </div>
            <div className="process-grid">
              {processSteps.map((step, index) => (
                <article className="process-step" key={step.number}>
                  <span>{step.number}</span>
                  <div className="process-dot" />
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                  {index < processSteps.length - 1 && <i aria-hidden="true" />}
                </article>
              ))}
            </div>
            <a className="text-link process-more-link" href="/evaluacion-inicial">
              Conoce más sobre nuestra evaluación <ArrowIcon />
            </a>
          </div>
        </section>

        <section className="section team-section">
          <div className="container team-grid">
            <div className="team-visual" aria-label="Espacio ilustrado del equipo GlowKids">
              <div className="team-blob">
                <span className="team-person person-a"><i /><b /></span>
                <span className="team-person person-b"><i /><b /></span>
                <span className="team-person person-c"><i /><b /></span>
                <SparkIcon />
              </div>
            </div>
            <div className="team-copy">
              <p className="eyebrow">Nuestro equipo</p>
              <h2>Profesionales que acompañan con conocimiento y cercanía.</h2>
              <p>
                El equipo de GlowKids está formado por profesionales comprometidos con la
                atención responsable, el aprendizaje continuo y el trabajo colaborativo.
              </p>
              <a className="text-link" href="/equipo">Conoce a nuestro equipo <ArrowIcon /></a>
            </div>
          </div>
        </section>

        <section className="section faq-section">
          <div className="container faq-grid">
            <div>
              <p className="eyebrow">Preguntas frecuentes</p>
              <h2>Información clara para dar el primer paso.</h2>
              <p>
                Si tienes una inquietud diferente, estaremos felices de orientarte.
              </p>
              <a className="text-link" href="/preguntas-frecuentes">Ver todas las respuestas <ArrowIcon /></a>
            </div>
            <div className="faq-list">
              {faqItems.slice(0, 3).map(({ question, answer }) => (
                <details key={question}>
                  <summary>{question}<span>+</span></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="contact-section">
          <div className="container contact-grid">
            <div className="contact-copy">
              <p className="eyebrow">Estamos aquí para acompañarte</p>
              <h2>Conversemos sobre el próximo paso.</h2>
              <p>Consulta los canales disponibles o solicita una evaluación inicial desde nuestra agenda.</p>
              <div className="contact-details">
                <p><span>Ubicación</span>Romería Plaza · Guayaquil, Ecuador</p>
                <p><span>Instagram</span><a href="https://www.instagram.com/glowkids.ec/" target="_blank" rel="noreferrer">@glowkids.ec</a></p>
                <p><span>Agenda</span><a href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Solicita una cita</a></p>
              </div>
            </div>
            <div className="contact-next-step">
              <p className="eyebrow">Agenda una cita</p>
              <h3>Comencemos por conocer a tu hijo.</h3>
              <p>El equipo revisará tu solicitud y confirmará la disponibilidad.</p>
              <a className="button" href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Solicitar evaluación</a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />

      <a
        className="whatsapp-float"
        href="https://www.instagram.com/glowkids.ec/"
        target="_blank"
        rel="noreferrer"
        aria-label="Contactar con GlowKids en Instagram mientras se configura WhatsApp"
      >
        <span>IG</span>
        <b>Instagram</b>
      </a>
    </>
  );
}
