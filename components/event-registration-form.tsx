"use client";

import { FormEvent, useState } from "react";

export function EventRegistrationForm({ eventId }: { eventId: string }) {
  const [message, setMessage] = useState("");
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const response = await fetch("/api/events/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, ...Object.fromEntries(new FormData(form).entries()) }),
    });
    const result = (await response.json()) as { error?: string; message?: string };
    setMessage(result.error ?? result.message ?? "");
    if (response.ok) form.reset();
  }
  return <form className="request-form" onSubmit={handleSubmit}><label>Nombre<input name="name" required minLength={2} maxLength={100} /></label><label>Teléfono<input name="phone" required pattern="[+0-9 ()-]{7,20}" /></label><label>Correo <small>(opcional)</small><input name="email" type="email" maxLength={150} /></label><button className="button" type="submit">Inscribirme</button><p className="form-status" aria-live="polite">{message}</p></form>;
}
