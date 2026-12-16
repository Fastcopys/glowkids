"use client";

import { FormEvent, useState } from "react";

export function UnifiedLoginForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [message, setMessage] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget).entries())),
        signal: controller.signal,
      });
      const result = await response.json() as { error?: string; mfaRequired?: boolean; destination?: string };
      setMfaRequired(Boolean(result.mfaRequired));
      if (!response.ok) throw new Error(result.error ?? "No fue posible iniciar sesión.");
      setStatus("idle");
      window.location.assign(result.destination ?? "/");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof DOMException && error.name === "AbortError"
        ? "El servidor tardó demasiado en responder. Revisa tu conexión e inténtalo nuevamente."
        : error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  return (
    <form className="admin-login-form" onSubmit={handleSubmit}>
      <label>Correo electrónico<input name="email" type="email" autoComplete="username" required maxLength={150} /></label>
      <label>Contraseña<input name="password" type="password" autoComplete="current-password" required minLength={12} /></label>
      {mfaRequired && <label>Código MFA<input name="mfaCode" inputMode="numeric" pattern="[0-9]{6}" required /></label>}
      <button className="button" type="submit" disabled={status === "sending"}>{status === "sending" ? "Verificando..." : "Iniciar sesión"}</button>
      <a className="auth-helper-link" href="/admin/recuperar">¿Olvidaste tu contraseña?</a>
      <p className="form-status error" role="alert">{message}</p>
    </form>
  );
}
