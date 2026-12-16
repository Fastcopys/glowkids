"use client";

import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";

export function PasswordResetForm() {
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");
    const response = await fetch("/api/auth/recovery/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: searchParams.get("token"), ...Object.fromEntries(new FormData(event.currentTarget).entries()) }),
    });
    const result = (await response.json()) as { error?: string; message?: string };
    if (!response.ok) {
      setStatus("error");
      setMessage(result.error ?? "No fue posible restablecer la contraseña.");
      return;
    }
    setStatus("idle");
    setMessage(result.message ?? "Contraseña actualizada.");
  }

  return <form className="admin-login-form" onSubmit={handleSubmit}><label>Nueva contraseña<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={200} /></label><label>Confirmar contraseña<input name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={200} /></label><button className="button" type="submit" disabled={status === "sending"}>{status === "sending" ? "Actualizando..." : "Actualizar contraseña"}</button><p className={`form-status ${status === "error" ? "error" : "success"}`} role="status">{message}</p></form>;
}
