import type { Metadata } from "next";
import { DevelopmentGuide } from "@/components/development-guide";
import { PageHero, PageShell } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Conociendo el desarrollo de mi hijo | GlowKids",
  description: "Herramienta educativa para observar comunicación y desarrollo infantil.",
};

export default function DevelopmentGuidePage() {
  return (
    <PageShell>
      <PageHero eyebrow="Herramienta educativa" title="Conociendo el desarrollo de mi hijo." description="Observa situaciones cotidianas de comunicación y desarrollo. La información es orientativa y no sustituye una evaluación profesional." />
      <section className="section"><div className="container"><DevelopmentGuide /></div></section>
    </PageShell>
  );
}
