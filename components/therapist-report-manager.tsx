"use client";

import { FormEvent, useState } from "react";
import { CollapsibleAdminForm } from "@/components/collapsible-admin-form";
import { ProgressReportForm } from "@/components/progress-report-form";
import { ReportAuthorAvatar } from "@/components/report-author-avatar";
import { ReportContentEditor } from "@/components/report-content-editor";
import { ReportSourceDocuments, StructuredReportContent } from "@/components/structured-report-content";

type Plan = {
  id: string;
  title: string;
  patient: { firstName: string; lastName: string };
};

type Report = {
  id: string;
  therapyPlanId: string | null;
  title: string;
  content: string;
  structuredContent: string | null;
  documents: { id: string; name: string; mimeType: string; kind: "SOURCE" | "IMAGE" | "ATTACHMENT" }[];
  approvedAt: string | null;
  correctionRequestedAt: string | null;
  correctionNote: string | null;
  updatedAt: string;
  professional: { firstName: string; lastName: string; profilePhoto: string | null };
};

export function TherapistReportManager({ plans, reports: initialReports }: { plans: Plan[]; reports: Report[] }) {
  const [reports, setReports] = useState(initialReports);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function updateReport(event: FormEvent<HTMLFormElement>, reportId: string) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusyReportId(reportId);
    setMessage("");
    try {
      const response = await fetch(`/api/portal/therapy/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: values.get("title"), structuredContent: values.get("structuredContent") }),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible actualizar el informe.");
      setReports((current) => current.map((report) => report.id === reportId
        ? { ...report, title: String(values.get("title")), content: String(values.get("structuredContent")).replace(/<[^>]*>/g, " "), structuredContent: String(values.get("structuredContent")), correctionRequestedAt: null, correctionNote: null, updatedAt: new Date().toISOString() }
        : report));
      setMessage(result.message ?? "Informe actualizado.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setBusyReportId(null);
    }
  }

  async function removeReport(reportId: string) {
    if (!window.confirm("¿Eliminar este informe? Esta acción no se puede deshacer.")) return;
    setBusyReportId(reportId);
    setMessage("");
    try {
      const response = await fetch(`/api/portal/therapy/reports/${reportId}`, { method: "DELETE" });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible eliminar el informe.");
      setReports((current) => current.filter((report) => report.id !== reportId));
      setMessage(result.message ?? "Informe eliminado.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setBusyReportId(null);
    }
  }

  return (
    <div className="therapist-report-list">
      {message && <p className="user-manager-message" role="status">{message}</p>}
      {plans.map((plan) => {
        const patientName = `${plan.patient.firstName} ${plan.patient.lastName}`.trim();
        const planReports = reports.filter((report) => report.therapyPlanId === plan.id);
        return (
          <section className="portal-panel" key={plan.id}>
            <div className="admin-panel-heading">
              <div>
                <h2>{patientName}</h2>
                <p>{plan.title}</p>
              </div>
              <CollapsibleAdminForm buttonLabel="Enviar informe de avance" title={`Informe de avance de ${patientName}`}>
                <ProgressReportForm therapyPlanId={plan.id} patientName={patientName} />
              </CollapsibleAdminForm>
            </div>
            {planReports.length > 0 && <div className="therapist-report-items">
              {planReports.map((report) => (
                <article className="therapist-report-item" key={report.id}>
                  <div className="therapist-report-heading">
                    <div className="report-author-heading">
                      <ReportAuthorAvatar {...report.professional} />
                      <h3>{report.title}</h3>
                    </div>
                    <span className={`status-badge ${report.approvedAt ? "status-confirmed" : report.correctionRequestedAt ? "status-rescheduled" : "status-pending"}`}>
                      {report.approvedAt ? "Aprobado" : report.correctionRequestedAt ? "Requiere corrección" : "Pendiente"}
                    </span>
                  </div>
                  {report.correctionNote && <p className="correction-notice"><strong>Corrección solicitada:</strong> {report.correctionNote}</p>}
                  <ReportSourceDocuments documents={report.documents} />
                  <StructuredReportContent structuredContent={report.structuredContent} plainText={report.content} sourceDocuments={report.documents} />
                  {!report.approvedAt && <details>
                    <summary>Editar informe</summary>
                    <form className="admin-password-form schedule-form" onSubmit={(event) => updateReport(event, report.id)}>
                      <label>Título<input name="title" required minLength={3} maxLength={160} defaultValue={report.title} /></label>
                      <ReportContentEditor name="structuredContent" initialHtml={report.structuredContent ?? `<p>${report.content.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character] ?? character)}</p>`} />
                      <button className="button" type="submit" disabled={busyReportId !== null}>{busyReportId === report.id ? "Guardando..." : "Guardar cambios"}</button>
                    </form>
                  </details>}
                  {!report.approvedAt && <button className="admin-delete-button report-delete-button" type="button" aria-label="Eliminar informe" title="Eliminar informe" disabled={busyReportId !== null} onClick={() => removeReport(report.id)}>
                    <svg className="delete-button-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5M14 11v5" />
                    </svg>
                    <span className="delete-button-label">Eliminar informe</span>
                  </button>}
                  {report.approvedAt && <p className="form-status">Este informe fue aprobado y solo puede eliminarlo el administrador.</p>}
                </article>
              ))}
            </div>}
          </section>
        );
      })}
    </div>
  );
}
