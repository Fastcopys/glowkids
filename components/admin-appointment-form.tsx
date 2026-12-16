"use client";

import { FormEvent, useState } from "react";

type Option = { id: string; name: string; address?: string; specialtyIds?: string[] };
type PatientOption = { id: string; name: string };

export function AdminAppointmentForm({
  specialties,
  professionals,
  patients,
}: {
  specialties: Option[];
  professionals: Option[];
  patients: PatientOption[];
}) {
  const [specialtyId, setSpecialtyId] = useState("");
  const [professionalId, setProfessionalId] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setMessage("");
    const form = event.currentTarget;
    const response = await fetch("/api/admin/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
    });
    const result = (await response.json()) as { error?: string; message?: string };
    if (!response.ok) {
      setMessage(result.error ?? "No fue posible crear la cita.");
      setSending(false);
      return;
    }
    form.reset();
    setSpecialtyId("");
    setProfessionalId("");
    setMessage(result.message ?? "Cita creada.");
    setSending(false);
  }

  const availableProfessionals = professionals.filter(
    (professional) => !specialtyId || professional.specialtyIds?.includes(specialtyId),
  );

  return (
    <form className="admin-password-form schedule-form" onSubmit={handleSubmit}>
      <label>Especialidad<select name="specialtyId" required value={specialtyId} onChange={(event) => { setSpecialtyId(event.target.value); setProfessionalId(""); }}><option value="">Selecciona</option>{specialties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Profesional<select name="professionalId" required value={professionalId} onChange={(event) => setProfessionalId(event.target.value)}><option value="" disabled>Selecciona</option>{availableProfessionals.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Fecha<input name="date" type="date" required /></label>
      <label>Hora<input name="time" type="time" required /></label>
      <label>Paciente<select name="patientId" required defaultValue=""><option value="" disabled>Selecciona un paciente</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name}</option>)}</select></label>
      <button className="button" type="submit" disabled={sending}>{sending ? "Creando..." : "Crear cita"}</button>
      <p className="form-status" aria-live="polite">{message}</p>
    </form>
  );
}
