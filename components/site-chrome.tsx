import type { ReactNode } from "react";
import Link from "next/link";
import { APPOINTMENT_WHATSAPP_HREF } from "@/lib/whatsapp";

function SignInIcon() {
  return (
    <svg className="sign-in-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M12 4h7a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-7" />
    </svg>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header inner-header">
      <div className="container nav-wrap">
        <Link className="brand" href="/" aria-label="GlowKids, inicio">
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
          <span><strong>Glow</strong>Kids</span>
        </Link>
        <nav className="desktop-nav" aria-label="Navegación principal">
          <Link href="/">Inicio</Link>
          <Link href="/nosotros">Nosotros</Link>
          <Link href="/especialidades">Especialidades</Link>
          <Link href="/contacto">Contacto</Link>
        </nav>
        <a className="button button-small desktop-cta" href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Agenda tu cita</a>
        <Link className="desktop-login" href="/login" aria-label="Iniciar sesión" title="Iniciar sesión">
          <SignInIcon />
          <span>Iniciar sesión</span>
        </Link>
        <details className="mobile-menu">
          <summary aria-label="Abrir o cerrar menú"><span /><span /><span /></summary>
          <div className="site-menu-panel">
            <p className="eyebrow">Explora GlowKids</p>
            <nav aria-label="Menú principal">
              <Link href="/">Inicio</Link>
              <Link href="/nosotros">Nosotros</Link>
              <Link href="/especialidades">Especialidades</Link>
              <Link href="/contacto">Contacto</Link>
            </nav>
            <Link className="site-menu-login" href="/login">
              <SignInIcon />
              <span>Iniciar sesión</span>
            </Link>
            <a className="button site-menu-cta" href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Agenda tu cita</a>
          </div>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer>
      <div className="container footer-grid">
        <div>
          <Link className="brand brand-light" href="/">
            <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
            <span><strong>Glow</strong>Kids</span>
          </Link>
          <p>Atención terapéutica infantil, humana y especializada en Guayaquil.</p>
        </div>
        <div>
          <h2>Explora</h2>
          <Link href="/nosotros">Nosotros</Link>
          <Link href="/especialidades">Especialidades</Link>
          <Link href="/evaluacion-inicial">Método</Link>
          <Link href="/equipo">Nuestro equipo</Link>
          <Link href="/orientador">Orientador para familias</Link>
          <Link href="/talleres">Talleres y eventos</Link>
          <Link href="/preguntas-frecuentes">Preguntas frecuentes</Link>
        </div>
        <div>
          <h2>Información</h2>
          <Link href="/contacto">Contacto</Link>
          <Link href="/privacidad">Privacidad</Link>
          <Link href="/terminos">Términos</Link>
          <Link href="/cookies">Cookies</Link>
        </div>
        <div>
          <h2>Portales</h2>
          <a href={APPOINTMENT_WHATSAPP_HREF} target="_blank" rel="noreferrer">Agenda tu cita</a>
          <Link href="/login">Iniciar sesión</Link>
        </div>
        <div>
          <h2>Ubicación</h2>
          <p>Romería Plaza<br />Guayaquil, Ecuador</p>
          <p className="footer-small">Horario por confirmar</p>
        </div>
      </div>
      <div className="container footer-bottom">
        <p>© 2026 GlowKids. Todos los derechos reservados.</p>
        <p>Diseñado con cuidado para crecer juntos.</p>
      </div>
    </footer>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className="page-hero">
      <div className="container page-hero-grid">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{description}</p>
          {children}
        </div>
        <div className="page-hero-graphic" aria-hidden="true">
          <span /><span /><span />
        </div>
      </div>
    </section>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <SiteHeader />
      <main id="contenido">{children}</main>
      <SiteFooter />
      <a className="whatsapp-float" href="https://www.instagram.com/glowkids.ec/" target="_blank" rel="noreferrer">
        <span>IG</span><b>Instagram</b>
      </a>
    </>
  );
}
