import { ReportPdfPreview } from "@/components/report-pdf-preview";

type ReportDocument = {
  id: string;
  name: string;
  mimeType: string;
  kind: "SOURCE" | "IMAGE" | "ATTACHMENT";
};

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export function StructuredReportContent({
  structuredContent,
  plainText,
  sourceDocuments = [],
}: {
  structuredContent: string | null;
  plainText: string;
  sourceDocuments?: ReportDocument[];
}) {
  if (sourceDocuments.some(({ kind, mimeType }) => kind === "SOURCE" && mimeType === "application/pdf")) {
    return null;
  }

  const html = structuredContent ?? `<p>${escapeHtml(plainText).replace(/\n/g, "<br>")}</p>`;
  return <div className="report-content-text structured-report-content" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function ReportSourceDocuments({ documents }: { documents: ReportDocument[] }) {
  const sources = documents.filter(({ kind }) => kind === "SOURCE");
  if (!sources.length) return null;

  return (
    <section className="report-source-documents" aria-label="Documento original del informe">
      {sources.map((document) => {
        const href = `/api/portal/therapy/reports/files/${document.id}`;
        const previewHref = `${href}#zoom=page-width`;
        const downloadHref = `${href}?download=1`;
        const isPdf = document.mimeType === "application/pdf";
        const canOpenInBrowser = isPdf || document.mimeType.startsWith("image/");
        return <article className="report-source-file" key={document.id}>
          <div className="report-source-file-heading">
            <strong>{document.name}</strong>
            {canOpenInBrowser && <a className="button button-small report-source-open" href={previewHref} target="_blank" rel="noopener noreferrer">Abrir documento</a>}
            <a className="button button-small" href={downloadHref}>Descargar archivo original</a>
          </div>
          {isPdf
            ? <details open>
                <summary>Documento completo</summary>
                <ReportPdfPreview src={href} title={document.name} />
              </details>
            : <p>Este archivo Word se conserva sin modificaciones. Descárgalo para abrirlo en Word u otra aplicación compatible.</p>}
        </article>;
      })}
    </section>
  );
}
