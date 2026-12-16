"use client";

import { FormEvent, useState } from "react";

type Props = {
  endpoint: string;
  value: string;
  options: { value: string; label: string }[];
  allowReschedule?: boolean;
};

export function AdminStatusForm({ endpoint, value, options, allowReschedule = false }: Props) {
  const [status, setStatus] = useState(value);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const form = new FormData(event.currentTarget);
    const response = await fetch(endpoint, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const result = (await response.json()) as { error?: string; message?: string };
    if (!response.ok) {
      setMessage(result.error ?? "No fue posible actualizar.");
      return;
    }
    setMessage(result.message ?? "Actualizado.");
  }

  return (
    <form className="admin-status-form" onSubmit={handleSubmit}>
      <select name="status" value={status} onChange={(event) => setStatus(event.target.value)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {allowReschedule && status === "RESCHEDULED" && (
        <>
          <input name="startsAt" type="datetime-local" required />
          <input name="reason" type="text" maxLength={300} placeholder="Motivo opcional" />
        </>
      )}
      <button type="submit">Guardar</button>
      <small aria-live="polite">{message}</small>
    </form>
  );
}
