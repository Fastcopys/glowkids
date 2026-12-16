import type { Metadata } from "next";
import { DM_Sans, Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-heading",
  subsets: ["latin"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "GlowKids | Terapia de lenguaje infantil en Guayaquil",
  description:
    "Atención terapéutica infantil especializada, cercana y personalizada en Guayaquil. Conoce GlowKids y solicita orientación profesional.",
  keywords: [
    "terapia de lenguaje en Guayaquil",
    "terapia de lenguaje infantil",
    "evaluación de lenguaje infantil",
    "centro terapéutico Guayaquil",
  ],
  openGraph: {
    title: "GlowKids | Cada pequeño paso, un gran logro",
    description:
      "Acompañamiento terapéutico especializado y humano para el desarrollo infantil.",
    locale: "es_EC",
    type: "website",
  },
  alternates: {
    canonical: "/",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${nunito.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
