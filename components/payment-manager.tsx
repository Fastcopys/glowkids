"use client";

import { FormEvent, useState } from "react";
import { CollapsibleAdminForm } from "@/components/collapsible-admin-form";

type Option = { id: string; name: string };
type Payment = {
  id: string;
  amountUsd: number;
  status: string;
  method: string;
  reference: string | null;
  createdAt: string;
  patient: { firstName: string; lastName: string };
};

const statuses = [
  ["PENDING", "Pendiente"],
  ["PAID", "Pagado"],
  ["REFUNDED", "Reembolsado"],
  ["CANCELLED", "Cancelado"],
];

export function PaymentManager({ patients, packages, initialPayments }: { patients: Option[]; packages: Option[]; initialPayments: Payment[] }) {
  const [payments, setPayments] = useState(initialPayments);
  const [message, setMessage] = useState("");

  async function createPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const response = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
    });
    const result = (await response.json()) as { error?: string; message?: string; payment?: Payment };
    if (!response.ok) {
      setMessage(result.error ?? "No fue posible registrar el pago.");
      return;
    }
    if (result.payment) setPayments((current) => [result.payment!, ...current]);
    form.reset();
    setMessage(result.message ?? "Pago registrado.");
  }

  async function updateStatus(id: string, status: string) {
    const response = await fetch(`/api/admin/payments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const result = (await response.json()) as { error?: string };
    if (!response.ok) {
      setMessage(result.error ?? "No fue posible actualizar el pago.");
      return;
    }
    setPayments((current) => current.map((payment) => payment.id === id ? { ...payment, status } : payment));
  }

  return (
    <div className="schedule-layout schedule-layout-list-only">
      <CollapsibleAdminForm buttonLabel="Registrar pago" title="Registrar pago">
      <form className="admin-password-form schedule-form" onSubmit={createPayment}>
        <h2>Registrar pago</h2>
        <label>Paciente<select name="patientId" required><option value="">Selecciona</option>{patients.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Plan <small>(opcional)</small><select name="packageId"><option value="">Sin plan</option>{packages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Monto USD<input name="amountUsd" type="number" min="0.01" step="0.01" required /></label>
        <label>Método<select name="method" required><option value="TRANSFERENCIA">Transferencia</option><option value="EFECTIVO">Efectivo</option><option value="POS">POS</option></select></label>
        <label>Referencia <small>(opcional)</small><input name="reference" maxLength={100} /></label>
        <button className="button" type="submit">Registrar</button>
        <p className="form-status" aria-live="polite">{message}</p>
      </form>
      </CollapsibleAdminForm>
      <section className="admin-panel">
        <div className="admin-panel-heading"><h2>Historial</h2></div>
        {payments.length === 0 ? <p className="admin-empty">No hay pagos registrados.</p> : <div className="admin-table-wrap"><table><thead><tr><th>Fecha</th><th>Paciente</th><th>Monto</th><th>Método</th><th>Referencia</th><th>Estado</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td>{new Intl.DateTimeFormat("es-EC", { dateStyle: "medium" }).format(new Date(payment.createdAt))}</td><td>{payment.patient.firstName} {payment.patient.lastName}</td><td>${Number(payment.amountUsd).toFixed(2)}</td><td>{payment.method}</td><td>{payment.reference ?? "—"}</td><td><select className="payment-status" value={payment.status} onChange={(event) => updateStatus(payment.id, event.target.value)}>{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></td></tr>)}</tbody></table></div>}
      </section>
    </div>
  );
}
