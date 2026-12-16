"use client";

import { FormEvent, useState } from "react";
import { CollapsibleAdminForm } from "@/components/collapsible-admin-form";

type EventItem = { id: string; name: string; description: string; startsAt: string; capacity: number; priceUsd: number | null; isPublished: boolean; _count: { registrations: number } };

export function EventManager({ initialEvents }: { initialEvents: EventItem[] }) {
  const [events, setEvents] = useState(initialEvents);
  const [message, setMessage] = useState("");

  async function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const response = await fetch("/api/admin/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
    });
    const result = (await response.json()) as { error?: string; message?: string; event?: EventItem };
    if (!response.ok) { setMessage(result.error ?? "No fue posible crear el evento."); return; }
    if (result.event) setEvents((current) => [result.event!, ...current]);
    form.reset();
    setMessage(result.message ?? "Evento creado.");
  }

  return <div className="schedule-layout schedule-layout-list-only"><CollapsibleAdminForm buttonLabel="Nuevo evento" title="Nuevo evento"><form className="admin-password-form schedule-form" onSubmit={createEvent}><label>Nombre<input name="name" required minLength={3} maxLength={150} /></label><label>Descripción<textarea name="description" required minLength={10} maxLength={2000} /></label><label>Fecha y hora<input name="startsAt" type="datetime-local" required /></label><label>Capacidad<input name="capacity" type="number" min="1" max="10000" required /></label><label>Precio USD <small>(opcional)</small><input name="priceUsd" type="number" min="0" step="0.01" /></label><label className="checkbox-label"><input name="isPublished" type="checkbox" value="true" /><span>Publicar inmediatamente</span></label><button className="button" type="submit">Guardar evento</button><p className="form-status" aria-live="polite">{message}</p></form></CollapsibleAdminForm><section className="admin-panel"><div className="admin-panel-heading"><h2>Eventos</h2></div>{events.length === 0 ? <p className="admin-empty">No hay eventos.</p> : <div className="admin-table-wrap"><table><thead><tr><th>Evento</th><th>Fecha</th><th>Inscritos</th><th>Estado</th></tr></thead><tbody>{events.map((item) => <tr key={item.id}><td>{item.name}<small>{item.priceUsd ? `$${Number(item.priceUsd).toFixed(2)}` : "Gratuito"}</small></td><td>{new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.startsAt))}</td><td>{item._count.registrations}/{item.capacity}</td><td>{item.isPublished ? "Publicado" : "Borrador"}</td></tr>)}</tbody></table></div>}</section></div>;
}
