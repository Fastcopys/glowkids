import type { Metadata } from "next";
import Link from "next/link";
import { PasswordRecoveryForm } from "@/components/password-recovery-form";

export const metadata: Metadata = { title: "Recuperar contraseña | GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default function RecoveryPage() {
  return <main className="admin-login-page"><section className="admin-login-card"><p className="eyebrow">Recuperación segura</p><h1>Restablecer contraseña.</h1><p>Si el correo está registrado, recibirás instrucciones válidas por tiempo limitado.</p><PasswordRecoveryForm /><Link className="auth-helper-link" href="/login">Volver al acceso</Link></section></main>;
}
