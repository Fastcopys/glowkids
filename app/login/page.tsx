import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { UnifiedLoginForm } from "@/components/unified-login-form";

export const metadata: Metadata = { title: "Iniciar sesión | GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default function LoginPage() {
  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <Link className="brand" href="/" aria-label="GlowKids, inicio">
          <BrandMark />
          <span><strong>Glow</strong>Kids</span>
        </Link>
        <p className="eyebrow">Acceso seguro</p>
        <h1>Iniciar sesión.</h1>
        <p>Ingresa con tu correo y contraseña. Te llevaremos al portal correspondiente a tu cuenta.</p>
        <UnifiedLoginForm />
      </section>
    </main>
  );
}
