import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventManager } from "@/components/event-manager";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Eventos | Administración GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminEventsPage() {
  const identity = await requireAdminPermission("content.view");
  if (!identity) notFound();
  const events = await prisma.event.findMany({ orderBy: { startsAt: "desc" }, take: 100, include: { _count: { select: { registrations: true } } } });
  return <section className="admin-content"><header className="admin-page-header"><div><p className="eyebrow">Contenido y comunidad</p><h1>Talleres y eventos</h1><p>Gestiona actividades visibles solo cuando estén aprobadas.</p></div></header><EventManager initialEvents={events.map((event) => ({ ...event, startsAt: event.startsAt.toISOString(), priceUsd: event.priceUsd ? Number(event.priceUsd) : null }))} /></section>;
}
