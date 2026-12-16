import type { Metadata } from "next";
import { PageHero, PageShell } from "@/components/site-chrome";

export const metadata: Metadata = { title: "Política de cookies | GlowKids" };

export default function CookiesPage() {
  return (
    <PageShell>
      <PageHero eyebrow="Información legal" title="Política de cookies." description="Información sobre tecnologías de almacenamiento y consentimiento." />
      <section className="section"><div className="container legal-copy">
        <h2>Cookies necesarias</h2><p>La plataforma utiliza únicamente tecnologías necesarias para funcionamiento y seguridad cuando sean requeridas.</p>
        <h2>Analítica opcional</h2><p>Las herramientas analíticas no esenciales deberán activarse únicamente después de obtener consentimiento y sin enviar datos personales o clínicos.</p>
        <h2>Gestión</h2><p>El centro deberá habilitar un gestor de preferencias antes de instalar servicios de analítica o publicidad.</p>
      </div></section>
    </PageShell>
  );
}
