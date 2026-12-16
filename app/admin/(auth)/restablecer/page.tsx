import type { Metadata } from "next";
import { Suspense } from "react";
import { PasswordResetForm } from "@/components/password-reset-form";

export const metadata: Metadata = { title: "Nueva contraseña | GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default function ResetPage() {
  return <main className="admin-login-page"><section className="admin-login-card"><p className="eyebrow">Nueva contraseña</p><h1>Protege tu cuenta.</h1><Suspense fallback={<p>Cargando formulario...</p>}><PasswordResetForm /></Suspense></section></main>;
}
