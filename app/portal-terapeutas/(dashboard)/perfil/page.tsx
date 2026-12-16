import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getPortalIdentity } from "@/lib/auth";

export const metadata: Metadata = { title: "Mi perfil | Portal del trabajador", robots: { index: false, follow: false } };
export const instant = false;

export default async function WorkerProfilePage() {
  const identity = await getPortalIdentity();
  if (!identity?.professionalId || !identity.professional) redirect("/login");
  const professional = identity.professional;

  return (
    <section className="portal-content">
      <header className="portal-page-header">
        <p className="eyebrow">Portal del trabajador</p>
        <h1>Mi perfil</h1>
        <p>Información profesional asociada a tu cuenta.</p>
      </header>
      <section className="portal-panel worker-profile">
        {professional.profilePhoto
          ? <Image className="worker-profile-photo" src={professional.profilePhoto} alt={`Foto de ${professional.firstName} ${professional.lastName}`} width={128} height={128} unoptimized />
          : <span className="worker-profile-photo worker-profile-initials" aria-hidden="true">{professional.firstName.charAt(0)}{professional.lastName.charAt(0)}</span>}
        <div>
          <p className="eyebrow">{professional.title}</p>
          <h2>{professional.firstName} {professional.lastName}</h2>
          <p>{identity.email}</p>
          <h3>Especialidades</h3>
          {professional.specialties.length
            ? <div className="worker-profile-specialties">{professional.specialties.map(({ name }) => <span key={name}>{name}</span>)}</div>
            : <p>Aún no tienes especialidades asignadas.</p>}
          {professional.biography && <><h3>Biografía</h3><p>{professional.biography}</p></>}
        </div>
      </section>
    </section>
  );
}
