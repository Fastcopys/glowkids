"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentLoadingTask, RenderTask } from "pdfjs-dist/types/src/display/api";

export function ReportPdfPreview({ src, title }: { src: string; title: string }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const viewportElement = viewportRef.current;
    const pagesElement = containerRef.current;
    if (!viewportElement || !pagesElement) return;
    const pdfPagesContainer: HTMLDivElement = pagesElement;

    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | undefined;
    let observer: IntersectionObserver | undefined;
    const visiblePages = new Set<HTMLElement>();
    const renderTasks = new Map<HTMLElement, RenderTask>();
    const renderPage = new Map<HTMLElement, () => Promise<void>>();

    pdfPagesContainer.replaceChildren();
    setStatus("loading");

    async function loadPdf() {
      try {
        const response = await fetch(src, { credentials: "same-origin" });
        if (!response.ok) throw new Error(`La solicitud del PDF respondió ${response.status}.`);
        const data = new Uint8Array(await response.arrayBuffer());
        const pdfjs = await import("pdfjs-dist/webpack.mjs");
        if (cancelled) return;

        const task = pdfjs.getDocument({ data, verbosity: 0 });
        loadingTask = task;
        const pdf = await task.promise;
        if (cancelled) return;

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const shell = document.createElement("div");
          shell.className = "report-pdf-page-shell";
          shell.style.aspectRatio = `${baseViewport.width} / ${baseViewport.height}`;
          shell.setAttribute("role", "img");
          shell.setAttribute("aria-label", `Página ${pageNumber} de ${pdf.numPages}`);
          pdfPagesContainer.append(shell);

          renderPage.set(shell, async () => {
            const layoutWidth = Math.max(1, pdfPagesContainer.clientWidth);
            const renderWidth = Math.max(layoutWidth, 900);
            const viewport = page.getViewport({ scale: renderWidth / baseViewport.width });
            const outputScale = Math.min(window.devicePixelRatio || 1, 1.5);
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d", { alpha: false });
            if (!context) throw new Error("No fue posible preparar el lienzo del PDF.");

            canvas.className = "report-pdf-page";
            canvas.width = Math.ceil(viewport.width * outputScale);
            canvas.height = Math.ceil(viewport.height * outputScale);
            canvas.style.width = "100%";
            canvas.style.height = "auto";

            const task = page.render({
              canvas,
              canvasContext: context,
              viewport,
              transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
              background: "#ffffff",
            });
            renderTasks.set(shell, task);
            try {
              await task.promise;
              if (!cancelled && visiblePages.has(shell)) shell.replaceChildren(canvas);
            } finally {
              renderTasks.delete(shell);
              if (!shell.contains(canvas)) {
                canvas.width = 0;
                canvas.height = 0;
              }
            }
          });
        }

        observer = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (!(entry.target instanceof HTMLElement)) continue;
            const shell = entry.target;
            const render = renderPage.get(shell);
            if (!render) continue;

            if (entry.isIntersecting) {
              visiblePages.add(shell);
              if (shell.childElementCount === 0 && shell.dataset.rendering !== "true") {
                shell.dataset.rendering = "true";
                void render()
                  .catch((error: unknown) => {
                    if (cancelled || !visiblePages.has(shell)) return;
                    console.error("No fue posible renderizar una página del informe.", error);
                    shell.textContent = "No fue posible mostrar esta página.";
                  })
                  .finally(() => {
                    delete shell.dataset.rendering;
                  });
              }
            } else {
              visiblePages.delete(shell);
              renderTasks.get(shell)?.cancel();
              shell.replaceChildren();
            }
          }
        }, { root: viewportElement, rootMargin: "500px 0px" });

        for (const shell of renderPage.keys()) observer.observe(shell);
        if (!cancelled) setStatus("ready");
      } catch (error) {
        if (cancelled) return;
        console.error("No fue posible preparar la vista previa del PDF.", error);
        setStatus("error");
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      observer?.disconnect();
      for (const task of renderTasks.values()) task.cancel();
      pdfPagesContainer.replaceChildren();
      if (loadingTask) {
        void loadingTask.destroy().catch((error: unknown) => {
          console.error("No fue posible cerrar el visor del PDF.", error);
        });
      }
    };
  }, [src]);

  return (
    <div ref={viewportRef} className="report-source-frame report-pdf-preview" aria-label={`Vista previa de ${title}`} aria-busy={status === "loading"}>
      <div ref={containerRef} className="report-pdf-pages" />
      {status === "loading" && <p className="report-pdf-status" role="status">Preparando vista previa…</p>}
      {status === "error" && <p className="report-pdf-status error" role="alert">No fue posible mostrar la vista previa. Usa “Abrir documento” o descarga el archivo original.</p>}
    </div>
  );
}
