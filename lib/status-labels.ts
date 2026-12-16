const labels: Record<string, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  RESCHEDULED: "Reprogramada",
  CANCELLED: "Cancelada",
  ATTENDED: "Atendida",
  NO_SHOW: "No asistió",
  ACTIVE: "Activo",
  INACTIVE: "Inactivo",
  LOCKED: "Bloqueado",
  PAUSED: "Pausado",
  COMPLETED: "Completado",
  DRAFT: "Borrador",
  PUBLISHED: "Publicado",
  PAID: "Pagado",
  REFUNDED: "Reembolsado",
  NEW: "Nueva",
  CONTACTED: "Contactada",
  CLOSED: "Cerrada",
};

export function statusLabel(status: string) {
  return labels[status] ?? status;
}
