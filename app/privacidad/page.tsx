import type { Metadata } from "next";
import { PageHero, PageShell } from "@/components/site-chrome";

export const metadata: Metadata = { title: "Política de privacidad | GlowKids" };

export default function PrivacidadPage() {
  return (
    <PageShell>
      <PageHero eyebrow="Información legal" title="Política de privacidad." description="Cómo recopilamos, usamos, protegemos y eliminamos los datos personales." />
      <section className="section"><div className="container legal-copy">
        <h2>Datos que recopilamos</h2><p>Al solicitar una cita, recopilamos los datos necesarios para gestionar el agendamiento: nombre del adulto responsable, teléfono, correo opcional, especialidad, fecha y hora solicitadas.</p>
        <h2>Datos que no solicitamos</h2><p>El formulario de citas no solicita diagnósticos, informes clínicos, fotografías de menores ni información sanitaria sensible.</p>
        <h2>Finalidad y base</h2><p>Los datos se utilizan para gestionar solicitudes de cita, confirmar disponibilidad y cumplir obligaciones legales. El tratamiento requiere consentimiento informado y se limita a la finalidad autorizada.</p>
        <h2>Conservación y derechos</h2><p>Los datos se conservarán solo durante el plazo necesario. Puedes solicitar acceso, rectificación, actualización, eliminación o revocación mediante los canales oficiales que el centro confirme.</p>
        <h2>Seguridad</h2><p>Aplicamos controles de acceso, cifrado en tránsito, registro de modificaciones y separación entre datos públicos, administrativos y clínicos.</p>
        <h2>Actualizaciones</h2><p>Esta política debe ser revisada por asesoría legal antes del lanzamiento público y actualizada cuando cambien los procesos o proveedores.</p>
      </div></section>
    </PageShell>
  );
}
