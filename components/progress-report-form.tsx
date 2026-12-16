"use client";

import { FormEvent, useEffect, useState } from "react";
import { ReportContentEditor } from "@/components/report-content-editor";

type PreviewResult = { error?: string; structuredContent?: string };

function getFileKey(file: File) {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

export function ProgressReportForm({ therapyPlanId, patientName }: { therapyPlanId: string; patientName: string }) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState<{ fileKey: string; html: string } | null>(null);
  const [editorVersion, setEditorVersion] = useState(0);
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(null);

  useEffect(() => () => {
    if (originalPreviewUrl) URL.revokeObjectURL(originalPreviewUrl);
  }, [originalPreviewUrl]);

  async function prepareDocument(form: HTMLFormElement) {
    const fileInput = form.elements.namedItem("file");
    const file = fileInput instanceof HTMLInputElement ? fileInput.files?.[0] : null;
    if (!file) {
      setMessage("Selecciona primero un PDF o documento Word.");
      return;
    }

    setPreviewing(true);
    setMessage("");
    setPreview(null);
    setOriginalPreviewUrl(null);
    try {
      const data = new FormData();
      data.set("therapyPlanId", therapyPlanId);
      data.set("file", file);
      const response = await fetch("/api/portal/therapy/reports/preview", { method: "POST", body: data });
      const result = await response.json() as PreviewResult;
      if (!response.ok) throw new Error(result.error ?? "No fue posible leer el documento.");
      if (!result.structuredContent) throw new Error("No se encontró contenido para revisar.");
      setPreview({ fileKey: getFileKey(file), html: result.structuredContent });
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        setOriginalPreviewUrl(URL.createObjectURL(file));
      }
      setEditorVersion((current) => current + 1);
      setMessage(file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
        ? "Documento listo. El PDF original se muestra sin cambios; también puedes revisar el texto importado."
        : "Documento listo. Revisa el texto importado y descarga el DOCX original para comprobar su formato.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setPreviewing(false);
    }
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fileInput = form.elements.namedItem("file");
    const file = fileInput instanceof HTMLInputElement ? fileInput.files?.[0] : null;
    if (!file || !preview || preview.fileKey !== getFileKey(file)) {
      setMessage("Prepara y revisa el documento seleccionado antes de enviarlo.");
      return;
    }

    setSending(true);
    setMessage("");
    try {
      const data = new FormData(form);
      const response = await fetch("/api/portal/therapy/reports", { method: "POST", body: data });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible enviar el informe.");
      form.reset();
      setPreview(null);
      setOriginalPreviewUrl(null);
      setMessage(result.message ?? "Informe enviado para aprobación.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setSending(false);
    }
  }

  function invalidatePreview() {
    setPreview(null);
    setOriginalPreviewUrl(null);
    setMessage("");
  }

  return (
    <form className="admin-password-form therapy-session-form report-upload-form" onSubmit={submitReport}>
      <h3>Enviar informe de avance</h3>
      <p>Sube un PDF o Word .docx. El PDF se muestra tal como fue cargado; el DOCX original se conserva para descargar. El informe solo será visible para la familia después de la aprobación.</p>
      <input type="hidden" name="therapyPlanId" value={therapyPlanId} />
      <label>Título del informe<input name="title" required minLength={3} maxLength={160} /></label>
      <label>Documento del informe de {patientName}
        <input name="file" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required onChange={invalidatePreview} />
      </label>
      <button className="button button-small" type="button" disabled={previewing || sending} onClick={(event) => {
        const form = event.currentTarget.form;
        if (form) void prepareDocument(form);
      }}>{previewing ? "Leyendo documento..." : "Preparar y revisar"}</button>
      {preview && <section className="report-import-review">
        {originalPreviewUrl && <>
          <h4>PDF original, sin modificaciones</h4>
          <iframe className="report-source-frame" src={originalPreviewUrl} title="Vista previa del PDF original" />
        </>}
        <details>
          <summary>{originalPreviewUrl ? "Revisar texto extraído (no reproduce tablas ni marcas de agua)" : "Revisar contenido importado; el DOCX original conserva su formato"}</summary>
          <ReportContentEditor key={editorVersion} name="structuredContent" initialHtml={preview.html} />
        </details>
      </section>}
      <button className="button" type="submit" disabled={sending || previewing || !preview}>
        {sending ? "Enviando..." : "Enviar a aprobación"}
      </button>
      <p className="form-status" role="status">{message}</p>
    </form>
  );
}
