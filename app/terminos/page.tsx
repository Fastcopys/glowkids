import type { Metadata } from "next";
import { PageHero, PageShell } from "@/components/site-chrome";

export const metadata: Metadata = { title: "Términos y condiciones | GlowKids" };

export default function TerminosPage() {
  return (
    <PageShell>
      <PageHero eyebrow="Información legal" title="Términos y condiciones." description="Condiciones de uso del sitio y solicitudes realizadas a GlowKids." />
      <section className="section"><div className="container legal-copy">
        <h2>Uso del sitio</h2><p>La información publicada es educativa y no sustituye una evaluación profesional ni establece diagnósticos.</p>
        <h2>Solicitudes de cita</h2><p>Enviar una solicitud no garantiza disponibilidad. Una cita solo se considera confirmada cuando el equipo la confirma de forma efectiva.</p>
        <h2>Cancelaciones</h2><p>Las políticas de cancelación, reprogramación y asistencia deben ser confirmadas por el centro antes de publicar condiciones definitivas.</p>
        <h2>Responsabilidad</h2><p>Los usuarios deben proporcionar datos veraces al solicitar citas o inscribirse a eventos, y evitar compartir información clínica sensible mediante formularios públicos.</p>
        <h2>Actualización</h2><p>Estas condiciones requieren validación legal antes del lanzamiento definitivo.</p>
      </div></section>
    </PageShell>
  );
}
