"use client";

import { FormEvent, useState } from "react";

export function SessionRecordForm({ therapyPlanId }: { therapyPlanId: string }) {
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const response = await fetch("/api/portal/therapy/session-records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ therapyPlanId, ...Object.fromEntries(new FormData(form).entries()) }),
    });
    const result = (await response.json()) as { error?: string; message?: string };
    setMessage(result.error ?? result.message ?? "");
    if (response.ok) form.reset();
  }

  return (
    <form className="admin-password-form therapy-session-form" onSubmit={handleSubmit}>
      <h3>Registrar sesión</h3>
      <label>Fecha y hora<input name="performedAt" type="datetime-local" required /></label>
      <label>Actividades realizadas<textarea name="activities" rows={4} required minLength={10} maxLength={3000} /></label>
      <label>Evolución observada<textarea name="evolution" rows={4} required minLength={10} maxLength={3000} /></label>
      <label>Recomendaciones <small>(opcional)</small><textarea name="recommendations" rows={3} maxLength={3000} /></label>
      <button className="button" type="submit">Guardar registro</button>
      <p className="form-status" aria-live="polite">{message}</p>
    </form>
  );
}
