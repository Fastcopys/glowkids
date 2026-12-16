"use client";

import { FormEvent, useEffect, useState } from "react";

type Option = { id: string; name: string };

export function AppointmentForm() {
  const [specialties, setSpecialties] = useState<Option[]>([]);
  const [selectedSpecialty, setSelectedSpecialty] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "sending" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/public/options")
      .then(async (response) => {
        if (!response.ok) throw new Error("La agenda no está disponible.");
        return response.json() as Promise<{ specialties: Option[] }>;
      })
      .then((data) => {
        setSpecialties(data.specialties);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "No fue posible cargar la agenda.");
      });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = (await response.json()) as { message?: string; error?: string; reference?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible registrar la solicitud.");
      setStatus("success");
      setMessage(`${result.message ?? "Solicitud registrada."} Referencia: ${result.reference ?? ""}`);
      form.reset();
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    }
  }

  return (
    <form className="request-form appointment-form" onSubmit={handleSubmit}>
      <label>Especialidad<select name="specialtyId" required disabled={status === "loading"} value={selectedSpecialty} onChange={(event) => setSelectedSpecialty(event.target.value)}><option value="">Selecciona una especialidad</option>{specialties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Fecha<input name="date" type="date" required /></label>
      <label>Hora<input name="time" type="time" required /></label>
      <label>Nombre del adulto responsable<input name="guardianName" required minLength={2} maxLength={100} /></label>
      <label>Teléfono<input name="phone" type="tel" required pattern="[+0-9 ()-]{7,20}" /></label>
      <label>Correo electrónico <span>(opcional)</span><input name="email" type="email" maxLength={150} /></label>
      <label className="consent-row"><input name="consent" type="checkbox" required value="true" /><span>Acepto la política de privacidad y el tratamiento de mis datos para esta solicitud.</span></label>
      <input className="honeypot" name="honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="button" type="submit" disabled={status === "loading" || status === "sending"}>{status === "sending" ? "Registrando..." : "Enviar solicitud"}</button>
      <div aria-live="polite" className={`form-status ${status}`}>{message}</div>
    </form>
  );
}
