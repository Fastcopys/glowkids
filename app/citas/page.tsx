import type { Metadata } from "next";
import { AppointmentForm } from "@/components/appointment-form";
import { PageHero, PageShell } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Solicitar evaluación | GlowKids",
  description: "Solicita una evaluación inicial en GlowKids. La cita queda pendiente hasta confirmación.",
};

export default function CitasPage() {
  return (
    <PageShell>
      <PageHero eyebrow="Agenda" title="Solicita una evaluación inicial." description="Selecciona la especialidad, sede y horario. La solicitud permanecerá pendiente hasta que el equipo confirme disponibilidad." />
      <section className="section">
        <div className="container appointment-grid">
          <div>
            <h2>Antes de solicitar</h2>
            <p>El horario elegido será registrado solo si permanece disponible. No solicitamos diagnósticos, informes clínicos ni fotografías de menores en este formulario.</p>
            <div className="process-mini">
              <p><b>1.</b> Selecciona especialidad y sede.</p>
              <p><b>2.</b> Elige fecha y hora.</p>
              <p><b>3.</b> Recibe confirmación efectiva del equipo.</p>
            </div>
          </div>
          <AppointmentForm />
        </div>
      </section>
    </PageShell>
  );
}
