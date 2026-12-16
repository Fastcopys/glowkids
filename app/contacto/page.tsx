import type { Metadata } from "next";
import { PageHero, PageShell } from "@/components/site-chrome";
import { APPOINTMENT_WHATSAPP_HREF } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contacto | GlowKids",
  description: "Contacta a GlowKids en Guayaquil para recibir orientación sobre evaluaciones terapéuticas.",
};

export default function ContactoPage() {
  return (
    <PageShell>
      <PageHero eyebrow="Contacto" title="Estamos aquí para acompañarte." description="Consulta nuestros canales disponibles y conoce cómo solicitar una evaluación." />
      <section className="section">
        <div className="container contact-page-grid contact-page-grid-single">
          <div className="contact-details large">
            <h2>Información oficial</h2>
            <p><span>Ubicación</span>Romería Plaza · Guayaquil, Ecuador</p>
            <p><span>Instagram</span><a href="https://www.instagram.com/glowkids.ec/" target="_blank" rel="noreferrer">@glowkids.ec</a></p>
            <p><span>WhatsApp de atención</span><a href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Escribir por WhatsApp</a></p>
            <p><span>Horarios</span>Pendientes de confirmación.</p>
            <a className="button" href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Solicitar evaluación</a>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
