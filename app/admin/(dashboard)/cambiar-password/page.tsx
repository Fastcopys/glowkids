import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/change-password-form";

export const metadata: Metadata = {
  title: "Cambiar contraseña | GlowKids",
  robots: { index: false, follow: false },
};
export const instant = false;

export default function ChangePasswordPage() {
  return (
    <section className="admin-content admin-password-page">
      <header className="admin-page-header">
        <div><p className="eyebrow">Seguridad</p><h1>Cambiar contraseña</h1><p>Usa una contraseña única de al menos 12 caracteres.</p></div>
      </header>
      <ChangePasswordForm />
    </section>
  );
}
