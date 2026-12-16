"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function ChangePasswordForm() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const response = await fetch("/api/admin/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible actualizar la contraseña.");
      router.push("/login");
      router.refresh();
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    }
  }

  return (
    <form className="admin-password-form" onSubmit={handleSubmit}>
      <label>Contraseña actual<input name="currentPassword" type="password" autoComplete="current-password" required minLength={12} /></label>
      <label>Nueva contraseña<input name="newPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={200} /></label>
      <label>Confirmar nueva contraseña<input name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={200} /></label>
      <button className="button" type="submit" disabled={status === "sending"}>{status === "sending" ? "Actualizando..." : "Actualizar contraseña"}</button>
      <p className="form-status error" role="alert">{message}</p>
    </form>
  );
}
