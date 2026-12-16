import type { Metadata } from "next";
import { connection } from "next/server";
import { EventRegistrationForm } from "@/components/event-registration-form";
import { PageHero, PageShell } from "@/components/site-chrome";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Talleres y eventos | GlowKids", description: "Talleres educativos y actividades para familias." };
export const instant = false;

export default async function EventsPage() {
  await connection();
  const events = await prisma.event.findMany({
    where: { isPublished: true, startsAt: { gte: new Date() } },
    orderBy: { startsAt: "asc" },
    include: { _count: { select: { registrations: true } } },
  });
  return <PageShell><PageHero eyebrow="Talleres y eventos" title="Aprender juntos también puede ser divertido." description="Actividades educativas confirmadas por GlowKids." /><section className="section"><div className="container event-grid">{events.length === 0 ? <div className="empty-state"><span>✦</span><h2>Próximamente</h2><p>No hay eventos publicados en este momento.</p></div> : events.map((event) => <article className="event-card" key={event.id}><span className="event-date">{new Intl.DateTimeFormat("es-EC", { dateStyle: "long", timeStyle: "short" }).format(event.startsAt)}</span><h2>{event.name}</h2><p>{event.description}</p><p><strong>{event.priceUsd ? `$${Number(event.priceUsd).toFixed(2)}` : "Gratuito"}</strong> · {event.capacity - event._count.registrations} cupos disponibles</p>{event._count.registrations < event.capacity ? <EventRegistrationForm eventId={event.id} /> : <p className="form-status error">Cupos agotados.</p>}</article>)}</div></section></PageShell>;
}
