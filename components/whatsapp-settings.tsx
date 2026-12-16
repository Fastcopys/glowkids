"use client";

import { FormEvent, useState } from "react";

export function WhatsAppSettings({ initialNumber }: { initialNumber: string }) {
  const [number, setNumber] = useState(initialNumber);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveNumber(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/settings/whatsapp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number }),
      });
      const result = await response.json() as { error?: string; message?: string; number?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible guardar el número.");
      setNumber(result.number ?? number);
      setMessage(result.message ?? "Número actualizado.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-password-form schedule-form" onSubmit={saveNumber}>
      <h2>WhatsApp de atención</h2>
      <p>Número que verán las familias para solicitar cambios o cancelaciones de citas.</p>
      <label>Número internacional<input value={number} onChange={(event) => setNumber(event.target.value)} required pattern="\+?[0-9]{8,15}" placeholder="+593939937996" /></label>
      <button className="button" type="submit" disabled={saving}>{saving ? "Guardando..." : "Guardar número"}</button>
      <p className="form-status" role="status">{message}</p>
    </form>
  );
}
