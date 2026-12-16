"use client";

import { FormEvent, useState } from "react";

export function PasswordRecoveryForm() {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");
    const response = await fetch("/api/auth/recovery/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget).entries())),
    });
    const result = (await response.json()) as { error?: string; message?: string };
    if (!response.ok) {
      setStatus("error");
      setMessage(result.error ?? "No fue posible procesar la solicitud.");
      return;
    }
    setStatus("idle");
    setMessage(result.message ?? "Solicitud procesada.");
  }

  return <form className="admin-login-form" onSubmit={handleSubmit}><label>Correo electrónico<input name="email" type="email" autoComplete="email" required maxLength={150} /></label><button className="button" type="submit" disabled={status === "sending"}>{status === "sending" ? "Enviando..." : "Enviar instrucciones"}</button><p className={`form-status ${status === "error" ? "error" : "success"}`} role="status">{message}</p></form>;
}
