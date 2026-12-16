import type { Metadata } from "next";
import Image from "next/image";
import { PageHero, PageShell } from "@/components/site-chrome";
import { prisma } from "@/lib/prisma";
import { APPOINTMENT_WHATSAPP_HREF } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Equipo profesional | GlowKids",
  description: "Información sobre el equipo profesional de GlowKids.",
};

export const instant = false;

export default async function EquipoPage() {
  const professionals = await prisma.professional.findMany({
    where: { isPublic: true },
    orderBy: { firstName: "asc" },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      title: true,
      biography: true,
      profilePhoto: true,
      specialties: { select: { specialty: { select: { name: true } } } },
    },
  });

  return (
    <PageShell>
      <PageHero eyebrow="Nuestro equipo" title="Profesionales comprometidos con una atención responsable." description="Los perfiles se publicarán únicamente cuando hayan sido validados y autorizados por cada profesional." />
      <section className="section">
        {professionals.length === 0 ? <div className="container empty-state">
          <span>GK</span>
          <h2>Directorio en preparación</h2>
          <p>Los perfiles se muestran únicamente después de validación y autorización profesional.</p>
          <a className="button" href="/contacto">Solicitar orientación</a>
        </div> : <div className="container team-directory">
          {professionals.map((professional) => <article key={professional.id}>{professional.profilePhoto ? <Image className="team-avatar team-avatar-photo" src={professional.profilePhoto} alt={`Foto de ${professional.firstName} ${professional.lastName}`} width={88} height={88} unoptimized /> : <span className="team-avatar">{professional.firstName.charAt(0)}{professional.lastName.charAt(0)}</span>}<p className="eyebrow">{professional.title}</p><h2>{professional.firstName} {professional.lastName}</h2><p>{professional.biography || "Información profesional disponible al solicitar orientación."}</p><div>{professional.specialties.map(({ specialty }) => <small key={specialty.name}>{specialty.name}</small>)}</div><a className="text-link" href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Solicitar cita →</a></article>)}
        </div>}
      </section>
    </PageShell>
  );
}
