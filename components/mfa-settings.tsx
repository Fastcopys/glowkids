"use client";

import { FormEvent, useEffect, useState } from "react";

export function MfaSettings() {
  const [state, setState] = useState<{ enabled: boolean; secret?: string; uri?: string } | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/mfa").then(async (response) => {
      if (!response.ok) throw new Error("No fue posible cargar MFA.");
      return response.json();
    }).then(setState).catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Error MFA."));
  }, []);

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const secret = state?.secret;
    if (!secret) return;
    const response = await fetch("/api/admin/mfa", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret }),
    });
    const result = (await response.json()) as { error?: string; message?: string };
    setMessage(result.error ?? result.message ?? "");
  }

  async function enable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/admin/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget).entries())),
    });
    const result = (await response.json()) as { error?: string; message?: string };
    setMessage(result.error ?? result.message ?? "");
    if (response.ok) setState({ enabled: true });
  }

  if (!state) return <p>{message || "Cargando configuración..."}</p>;
  if (state.enabled) return <div className="mfa-status"><strong>MFA activo</strong><p>Tu cuenta requiere un código de autenticación durante el ingreso.</p></div>;

  return <div className="mfa-settings"><p>Agrega esta clave a una aplicación autenticadora:</p><code>{state.secret}</code><form onSubmit={prepare}><button className="button" type="submit">Preparar secreto</button></form><form onSubmit={enable}><label>Código de 6 dígitos<input name="code" inputMode="numeric" pattern="[0-9]{6}" required /></label><button className="button" type="submit">Activar MFA</button></form><p className="form-status" aria-live="polite">{message}</p></div>;
}
