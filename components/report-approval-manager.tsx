"use client";

import { useState } from "react";
import { ReportAuthorAvatar } from "@/components/report-author-avatar";
import { ReportSourceDocuments, StructuredReportContent } from "@/components/structured-report-content";

type Report = {
  id: string;
  title: string;
  content: string;
  structuredContent: string | null;
  documents: { id: string; name: string; mimeType: string; kind: "SOURCE" | "IMAGE" | "ATTACHMENT" }[];
  createdAt: string;
  approvedAt: string | null;
  correctionRequestedAt: string | null;
  correctionNote: string | null;
  approvedBy: { email: string } | null;
  patient: { firstName: string; lastName: string };
  professional: { firstName: string; lastName: string; profilePhoto: string | null };
};

export function ReportApprovalManager({ reports: initialReports }: { reports: Report[] }) {
  const [reports, setReports] = useState(initialReports);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function approve(reportId: string) {
    setBusyReportId(reportId);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/reports/${reportId}/approve`, { method: "POST" });
      const result = await response.json() as { error?: string; message?: string; approvedAt?: string; approvedBy?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible aprobar el informe.");
      setReports((current) => current.map((report) => report.id === reportId
        ? { ...report, approvedAt: result.approvedAt ?? new Date().toISOString(), approvedBy: { email: result.approvedBy ?? "" } }
        : report));
      setMessage(result.message ?? "Informe aprobado.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setBusyReportId(null);
    }
  }

  async function requestCorrection(reportId: string, note: string) {
    setBusyReportId(reportId);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/reports/${reportId}/correction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const result = await response.json() as { error?: string; message?: string; correctionRequestedAt?: string; correctionNote?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible enviar a corrección.");
      setReports((current) => current.map((report) => report.id === reportId
        ? { ...report, correctionRequestedAt: result.correctionRequestedAt ?? new Date().toISOString(), correctionNote: result.correctionNote ?? note }
        : report));
      setMessage(result.message ?? "Informe enviado a corrección.");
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
      const response = await fetch(`/api/admin/reports/${reportId}`, { method: "DELETE" });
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

  if (!reports.length) return <section className="admin-panel"><p className="admin-empty">No hay informes para revisar.</p></section>;

  return <section className="report-approval-list">
    {message && <p className="user-manager-message" role="status">{message}</p>}
    {reports.map((report) => <article className="admin-panel report-approval-card" key={report.id}>
      <div className="admin-panel-heading">
        <div className="report-author-heading">
          <ReportAuthorAvatar {...report.professional} />
          <div><h2>{report.title}</h2><p>{report.patient.firstName} {report.patient.lastName} · {report.professional.firstName} {report.professional.lastName}</p></div>
        </div>
        <span className={`status-badge ${report.approvedAt ? "status-confirmed" : report.correctionRequestedAt ? "status-rescheduled" : "status-pending"}`}>{report.approvedAt ? "Aprobado" : report.correctionRequestedAt ? "Requiere corrección" : "Pendiente"}</span>
      </div>
      <div className="report-approval-content">
        <p>Enviado {new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(new Date(report.createdAt))}</p>
        <ReportSourceDocuments documents={report.documents} />
        {!report.documents.some(({ mimeType }) => mimeType === "application/pdf") && (
          <details><summary>Ver contenido importado del informe</summary><StructuredReportContent structuredContent={report.structuredContent} plainText={report.content} sourceDocuments={report.documents} /></details>
        )}
        {report.approvedAt && <p>Aprobado por {report.approvedBy?.email} el {new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(new Date(report.approvedAt))}</p>}
        {report.correctionNote && <p><strong>Corrección solicitada:</strong> {report.correctionNote}</p>}
        {!report.approvedAt && <div className="admin-row-actions">
          <button className="button" type="button" disabled={busyReportId !== null} onClick={() => approve(report.id)}>{busyReportId === report.id ? "Aprobando..." : "Aprobar y compartir con la familia"}</button>
          <button className="admin-delete-button" type="button" disabled={busyReportId !== null} onClick={() => {
            const note = window.prompt("Indica qué debe corregir el trabajador:");
            if (note?.trim()) void requestCorrection(report.id, note.trim());
          }}>Enviar a corrección</button>
        </div>}
        <button className="admin-delete-button report-delete-button" type="button" aria-label="Eliminar informe" title="Eliminar informe" disabled={busyReportId !== null} onClick={() => removeReport(report.id)}>
          <svg className="delete-button-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5M14 11v5" />
          </svg>
          <span className="delete-button-label">Eliminar informe</span>
        </button>
      </div>
    </article>)}
  </section>;
}
