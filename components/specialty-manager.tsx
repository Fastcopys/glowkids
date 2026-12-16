"use client";

import { FormEvent, useRef, useState } from "react";
import Image from "next/image";
import { AdminDialog } from "@/components/admin-dialog";
import { CollapsibleAdminForm } from "@/components/collapsible-admin-form";
import { specialtyPageContentSchema, type SpecialtyArea, type SpecialtyFaq } from "@/lib/specialty-content";

type Specialty = {
  id: string;
  name: string;
  description: string;
  heroTitle: string;
  heroDescription: string;
  introduction: string;
  whenToConsult: string;
  evaluationDetails: string;
  sessionDetails: string;
  disclaimer: string;
  areas: SpecialtyArea[];
  faqs: SpecialtyFaq[];
  isPublished: boolean;
  pageComplete: boolean;
};
type SpecialtyRecord = Omit<Specialty, "pageComplete">;

function SpecialtyContentFields({
  specialty,
  required = false,
}: {
  specialty?: Specialty;
  required?: boolean;
}) {
  const [areas, setAreas] = useState(() => (
    (specialty?.areas.length ? specialty.areas : [{ title: "", description: "" }])
      .map((area, key) => ({ ...area, key }))
  ));
  const [faqs, setFaqs] = useState(() => (
    (specialty?.faqs.length ? specialty.faqs : [{ question: "", answer: "" }])
      .map((faq, key) => ({ ...faq, key }))
  ));
  const nextAreaKey = useRef(areas.length);
  const nextFaqKey = useRef(faqs.length);

  return (
    <div className="specialty-content-fields">
      <p className="specialty-form-note">Esta información se usa para generar la página pública. Completa todas las secciones para poder publicarla.</p>
      <fieldset className="specialty-content-group">
        <legend>Presentación de la página</legend>
        <label>Título principal<input name="heroTitle" required={required} minLength={5} maxLength={140} defaultValue={specialty?.heroTitle ?? ""} /></label>
        <label>Descripción principal<textarea name="heroDescription" required={required} minLength={20} maxLength={1000} rows={3} defaultValue={specialty?.heroDescription ?? ""} /></label>
        <label>Introducción<textarea name="introduction" required={required} minLength={20} maxLength={2000} rows={4} defaultValue={specialty?.introduction ?? ""} /></label>
      </fieldset>

      <fieldset className="specialty-content-group">
        <legend>Información del servicio</legend>
        <label>¿Cuándo acudir?<textarea name="whenToConsult" required={required} minLength={20} maxLength={2000} rows={4} defaultValue={specialty?.whenToConsult ?? ""} /></label>
        <label>¿Qué incluye la evaluación?<textarea name="evaluationDetails" required={required} minLength={20} maxLength={2000} rows={4} defaultValue={specialty?.evaluationDetails ?? ""} /></label>
        <label>¿Cómo se desarrolla una sesión?<textarea name="sessionDetails" required={required} minLength={20} maxLength={2000} rows={4} defaultValue={specialty?.sessionDetails ?? ""} /></label>
        <label>Nota informativa<textarea name="disclaimer" required={required} minLength={20} maxLength={1000} rows={3} defaultValue={specialty?.disclaimer ?? ""} /></label>
      </fieldset>

      <fieldset className="specialty-content-group">
        <legend>Áreas de intervención</legend>
        {areas.map((area, index) => (
          <div className="specialty-repeat-row" key={area.key}>
            <label>Área {index + 1}<input name="areaTitle" required={required} minLength={2} maxLength={100} defaultValue={area.title} /></label>
            <label>Descripción del área<textarea name="areaDescription" required={required} minLength={10} maxLength={500} rows={2} defaultValue={area.description} /></label>
            {areas.length > 1 && <button className="admin-delete-button" type="button" onClick={() => setAreas((current) => current.filter((item) => item.key !== area.key))}>Quitar área</button>}
          </div>
        ))}
        {areas.length < 10 && (
          <button className="button button-small specialty-add-row" type="button" onClick={() => {
            const key = nextAreaKey.current++;
            setAreas((current) => [...current, { key, title: "", description: "" }]);
          }}>Agregar área</button>
        )}
      </fieldset>

      <fieldset className="specialty-content-group">
        <legend>Preguntas frecuentes</legend>
        {faqs.map((faq, index) => (
          <div className="specialty-repeat-row" key={faq.key}>
            <label>Pregunta {index + 1}<input name="faqQuestion" required={required} minLength={5} maxLength={250} defaultValue={faq.question} /></label>
            <label>Respuesta<textarea name="faqAnswer" required={required} minLength={10} maxLength={1000} rows={3} defaultValue={faq.answer} /></label>
            {faqs.length > 1 && <button className="admin-delete-button" type="button" onClick={() => setFaqs((current) => current.filter((item) => item.key !== faq.key))}>Quitar pregunta</button>}
          </div>
        ))}
        {faqs.length < 10 && (
          <button className="button button-small specialty-add-row" type="button" onClick={() => {
            const key = nextFaqKey.current++;
            setFaqs((current) => [...current, { key, question: "", answer: "" }]);
          }}>Agregar pregunta</button>
        )}
      </fieldset>
    </div>
  );
}

function specialtyPayload(values: FormData) {
  const getText = (name: string) => {
    const value = values.get(name);
    return typeof value === "string" ? value : "";
  };
  const getTexts = (name: string) => values.getAll(name).map((value) => typeof value === "string" ? value : "");

  const areaTitles = getTexts("areaTitle");
  const areaDescriptions = getTexts("areaDescription");
  const faqQuestions = getTexts("faqQuestion");
  const faqAnswers = getTexts("faqAnswer");

  return {
    name: getText("name"),
    description: getText("description"),
    heroTitle: getText("heroTitle"),
    heroDescription: getText("heroDescription"),
    introduction: getText("introduction"),
    whenToConsult: getText("whenToConsult"),
    evaluationDetails: getText("evaluationDetails"),
    sessionDetails: getText("sessionDetails"),
    disclaimer: getText("disclaimer"),
    areas: areaTitles.map((title, index) => ({ title, description: areaDescriptions[index] ?? "" })),
    faqs: faqQuestions.map((question, index) => ({ question, answer: faqAnswers[index] ?? "" })),
    isPublished: getText("isPublished") === "true",
  };
}

type Professional = {
  id: string;
  firstName: string;
  lastName: string;
  title: string;
  biography: string | null;
  email: string;
  isPublic: boolean;
  profilePhoto: string | null;
  specialties: { specialty: { id: string; name: string } }[];
};

export function SpecialtyManager({
  initialSpecialties,
  initialProfessionals,
}: {
  initialSpecialties: Specialty[];
  initialProfessionals: Professional[];
}) {
  const [specialties, setSpecialties] = useState(initialSpecialties);
  const [professionals, setProfessionals] = useState(initialProfessionals);
  const [specialtyMessage, setSpecialtyMessage] = useState("");
  const [professionalMessage, setProfessionalMessage] = useState("");

  async function updateSpecialty(event: FormEvent<HTMLFormElement>, specialtyId: string, close: () => void) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const response = await fetch(`/api/admin/specialties/${specialtyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(specialtyPayload(values)),
    });
    const result = await response.json() as { error?: string; message?: string; specialty?: SpecialtyRecord };
    if (!response.ok) {
      setSpecialtyMessage(result.error ?? "No fue posible actualizar la especialidad.");
      return;
    }
    if (result.specialty) {
      const updated = {
        ...result.specialty,
        pageComplete: specialtyPageContentSchema.safeParse(result.specialty).success,
      };
      setSpecialties((current) => current.map((item) => item.id === specialtyId ? updated : item));
    }
    setSpecialtyMessage(result.message ?? "Especialidad actualizada.");
    close();
  }

  async function deleteSpecialty(specialty: Specialty) {
    if (!window.confirm(`¿Eliminar la especialidad "${specialty.name}"?`)) return;
    const response = await fetch(`/api/admin/specialties/${specialty.id}`, { method: "DELETE" });
    const result = await response.json() as { error?: string; message?: string };
    if (!response.ok) {
      setSpecialtyMessage(result.error ?? "No fue posible eliminar la especialidad.");
      return;
    }
    setSpecialties((current) => current.filter((item) => item.id !== specialty.id));
    setSpecialtyMessage(result.message ?? "Especialidad eliminada.");
  }

  async function updateProfessional(event: FormEvent<HTMLFormElement>, professionalId: string, close: () => void) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (!formData.has("isPublic")) formData.set("isPublic", "false");
    const response = await fetch(`/api/admin/professionals/${professionalId}`, { method: "PATCH", body: formData });
    const result = await response.json() as { error?: string; message?: string; professional?: Professional };
    if (!response.ok) {
      setProfessionalMessage(result.error ?? "No fue posible actualizar el trabajador.");
      return;
    }
    if (result.professional) setProfessionals((current) => current.map((item) => item.id === professionalId ? result.professional! : item));
    setProfessionalMessage(result.message ?? "Trabajador actualizado.");
    close();
  }

  async function deleteProfessional(professional: Professional) {
    if (!window.confirm(`¿Eliminar a ${professional.firstName} ${professional.lastName} y su cuenta de acceso?`)) return;
    const response = await fetch(`/api/admin/professionals/${professional.id}`, { method: "DELETE" });
    const result = await response.json() as { error?: string; message?: string };
    if (!response.ok) {
      setProfessionalMessage(result.error ?? "No fue posible eliminar el trabajador.");
      return;
    }
    setProfessionals((current) => current.filter((item) => item.id !== professional.id));
    setProfessionalMessage(result.message ?? "Trabajador eliminado.");
  }

  async function createSpecialty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const response = await fetch("/api/admin/specialties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(specialtyPayload(values)),
    });
    const result = (await response.json()) as { error?: string; message?: string; specialty?: SpecialtyRecord };
    if (!response.ok) {
      setSpecialtyMessage(result.error ?? "No fue posible crear la especialidad.");
      return;
    }
    if (result.specialty) setSpecialties((current) => [{ ...result.specialty!, pageComplete: true }, ...current]);
    form.reset();
    setSpecialtyMessage(result.message ?? "Especialidad creada.");
  }

  async function createProfessional(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    if (!formData.has("isPublic")) formData.set("isPublic", "false");
    const response = await fetch("/api/admin/professionals", {
      method: "POST",
      body: formData,
    });
    const result = (await response.json()) as { error?: string; message?: string; professional?: Professional };
    if (!response.ok) {
      setProfessionalMessage(result.error ?? "No fue posible crear el trabajador.");
      return;
    }
    if (result.professional) setProfessionals((current) => [result.professional!, ...current]);
    form.reset();
    setProfessionalMessage(result.message ?? "Trabajador creado.");
  }

  return (
    <div className="specialty-manager">
      <div className="specialty-manager-actions">
        <CollapsibleAdminForm buttonLabel="Nueva especialidad" title="Nueva especialidad">
          <form className="admin-password-form schedule-form" onSubmit={createSpecialty}>
            <label>Nombre<input name="name" required minLength={2} maxLength={100} /></label>
            <label>Descripción breve para el listado<textarea name="description" required minLength={10} maxLength={1000} rows={3} /></label>
            <SpecialtyContentFields required />
            <label className="checkbox-label"><input name="isPublished" type="checkbox" value="true" /><span>Mostrar en el sitio web</span></label>
            <button className="button" type="submit">Guardar especialidad</button>
            <p className="form-status" aria-live="polite">{specialtyMessage}</p>
          </form>
        </CollapsibleAdminForm>
        <CollapsibleAdminForm buttonLabel="Nuevo trabajador" title="Crear cuenta de trabajador">
          <form className="admin-password-form schedule-form" onSubmit={createProfessional}>
            <label>Nombres<input name="firstName" required minLength={2} maxLength={80} /></label>
            <label>Apellidos<input name="lastName" required minLength={2} maxLength={80} /></label>
            <label>Cargo profesional<input name="title" required minLength={2} maxLength={120} /></label>
            <label>Correo de acceso<input name="email" type="email" required maxLength={150} /></label>
            <label>Contraseña temporal<input name="password" type="password" required minLength={12} maxLength={200} /></label>
            <label>Especialidad<select name="specialtyId" required defaultValue=""><option value="" disabled>Selecciona una especialidad</option>{specialties.map((specialty) => <option key={specialty.id} value={specialty.id}>{specialty.name}</option>)}</select></label>
            <label>Biografía <small>(opcional)</small><textarea name="biography" maxLength={2000} rows={4} /></label>
            <label>Foto de perfil <small>(JPG, PNG o WebP; máximo 2 MB)</small><input name="profilePhoto" type="file" accept="image/jpeg,image/png,image/webp" /></label>
            <label className="checkbox-label"><input name="isPublic" type="checkbox" value="true" /><span>Mostrar el perfil en el sitio web</span></label>
            <button className="button" type="submit">Crear trabajador</button>
            <p className="form-status" aria-live="polite">{professionalMessage}</p>
          </form>
        </CollapsibleAdminForm>
      </div>
      <div className="specialty-data-grid">
        <section className="admin-panel">
          <div className="admin-panel-heading"><h2>Especialidades</h2></div>
          {specialtyMessage && <p className="user-manager-message" role="status">{specialtyMessage}</p>}
          {specialties.length === 0 ? <p className="admin-empty">No hay especialidades registradas.</p> : (
            <div className="admin-table-wrap">
              <table>
                <thead><tr><th>Nombre</th><th>Descripción</th><th>Página pública</th><th>Visibilidad</th><th>Acciones</th></tr></thead>
                <tbody>{specialties.map((specialty) => (
                  <tr key={specialty.id}>
                    <td>{specialty.name}</td>
                    <td>{specialty.description}</td>
                    <td>{specialty.pageComplete ? "Completa" : "Incompleta"}</td>
                    <td>{specialty.isPublished && specialty.pageComplete ? "Pública" : specialty.isPublished ? "Incompleta, no visible" : "Interna"}</td>
                    <td><div className="admin-row-actions">
                      <AdminDialog buttonLabel="Editar" title={`Editar ${specialty.name}`}>
                        {(close) => <form className="admin-password-form schedule-form" onSubmit={(event) => updateSpecialty(event, specialty.id, close)}>
                          <label>Nombre<input name="name" required minLength={2} maxLength={100} defaultValue={specialty.name} /></label>
                          <label>Descripción breve para el listado<textarea name="description" required minLength={10} maxLength={1000} rows={3} defaultValue={specialty.description} /></label>
                          <SpecialtyContentFields specialty={specialty} />
                          <label className="checkbox-label"><input name="isPublished" type="checkbox" value="true" defaultChecked={specialty.isPublished} /><span>Mostrar en el sitio web</span></label>
                          <button className="button" type="submit">Guardar cambios</button>
                        </form>}
                      </AdminDialog>
                      <button className="admin-delete-button" type="button" onClick={() => deleteSpecialty(specialty)}>Eliminar</button>
                    </div></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
        <section className="admin-panel">
          <div className="admin-panel-heading"><h2>Trabajadores</h2></div>
          {professionalMessage && <p className="user-manager-message" role="status">{professionalMessage}</p>}
          {professionals.length === 0 ? <p className="admin-empty">No hay trabajadores registrados.</p> : (
            <div className="admin-table-wrap">
              <table>
                <thead><tr><th>Nombre</th><th>Especialidad</th><th>Cuenta</th><th>Foto</th><th>Perfil</th><th>Acciones</th></tr></thead>
                <tbody>{professionals.map((professional) => (
                  <tr key={professional.id}>
                    <td>{professional.firstName} {professional.lastName}<small>{professional.title}</small></td>
                    <td>{professional.specialties.map(({ specialty }) => specialty.name).join(", ")}</td>
                    <td>{professional.email}</td>
                    <td>{professional.profilePhoto ? <Image className="professional-avatar-small" src={professional.profilePhoto} alt={`Foto de ${professional.firstName} ${professional.lastName}`} width={44} height={44} unoptimized /> : "—"}</td>
                    <td>{professional.isPublic ? "Público" : "Privado"}</td>
                    <td><div className="admin-row-actions">
                      <AdminDialog buttonLabel="Editar" title={`Editar ${professional.firstName} ${professional.lastName}`}>
                        {(close) => <form className="admin-password-form schedule-form" onSubmit={(event) => updateProfessional(event, professional.id, close)}>
                          <label>Nombres<input name="firstName" required minLength={2} maxLength={80} defaultValue={professional.firstName} /></label>
                          <label>Apellidos<input name="lastName" required minLength={2} maxLength={80} defaultValue={professional.lastName} /></label>
                          <label>Cargo profesional<input name="title" required minLength={2} maxLength={120} defaultValue={professional.title} /></label>
                          <label>Correo de acceso<input name="email" type="email" required maxLength={150} defaultValue={professional.email === "Sin cuenta" ? "" : professional.email} /></label>
                          <label>Nueva contraseña temporal <small>({professional.email === "Sin cuenta" ? "requerida para crear su cuenta" : "opcional"}; mínimo 12 caracteres)</small><input name="password" type="password" required={professional.email === "Sin cuenta"} minLength={12} maxLength={200} /></label>
                          <label>Especialidad<select name="specialtyId" required defaultValue={professional.specialties[0]?.specialty.id ?? ""}><option value="" disabled>Selecciona una especialidad</option>{specialties.map((specialty) => <option key={specialty.id} value={specialty.id}>{specialty.name}</option>)}</select></label>
                          <label>Biografía<textarea name="biography" maxLength={2000} rows={4} defaultValue={professional.biography ?? ""} /></label>
                          <label>Foto de perfil <small>(JPG, PNG o WebP; máximo 2 MB)</small><input name="profilePhoto" type="file" accept="image/jpeg,image/png,image/webp" /></label>
                          {professional.profilePhoto && <label className="checkbox-label"><input name="removePhoto" type="checkbox" value="true" /><span>Eliminar foto actual</span></label>}
                          <label className="checkbox-label"><input name="isPublic" type="checkbox" value="true" defaultChecked={professional.isPublic} /><span>Mostrar el perfil en el sitio web</span></label>
                          <button className="button" type="submit">Guardar cambios</button>
                        </form>}
                      </AdminDialog>
                      <button className="admin-delete-button" type="button" onClick={() => deleteProfessional(professional)}>Eliminar</button>
                    </div></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
