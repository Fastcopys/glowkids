import { describe, expect, it } from "vitest";
import {
  extractInlineReportImages,
  getReferencedReportImageIds,
  parseReportDocument,
  sanitizeReportHtml,
} from "@/lib/report-import";

const onePixelPng = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0Z8AAAAASUVORK5CYII=";

function createPdfFixture() {
  const stream = "BT /F1 12 Tf 72 720 Td (This report has enough text for a PDF parser test.) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf);
}

describe("report import HTML", () => {
  it("extracts text from a PDF", async () => {
    const parsed = await parseReportDocument("sample.pdf", createPdfFixture());

    expect(parsed.kind).toBe("pdf");
    expect(parsed.plainText).toContain("This report has enough text for a PDF parser test.");
    expect(parsed.structuredContent).not.toContain("Página");
  });

  it("removes scripts, event handlers, and remote image sources", () => {
    const html = sanitizeReportHtml(
      '<p onclick="alert(1)">Informe seguro<script>alert(1)</script></p><img src="https://example.com/image.png">',
    );

    expect(html).toContain("<p>Informe seguro</p>");
    expect(html).not.toContain("script");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("https://");
  });

  it("extracts inline images and replaces data URLs with private document URLs", () => {
    const imported = extractInlineReportImages(
      `<p>Este informe tiene contenido suficiente para su revisión clínica.</p><img src="data:image/png;base64,${onePixelPng}" alt="Gráfico">`,
    );

    expect(imported.images).toHaveLength(1);
    expect(imported.images[0].mimeType).toBe("image/png");
    expect(imported.structuredContent).toContain(`/api/portal/therapy/reports/files/${imported.images[0].id}`);
    expect(imported.structuredContent).not.toContain("data:image");
    expect(getReferencedReportImageIds(imported.structuredContent)).toEqual([imported.images[0].id]);
  });

  it("rejects malformed inline image data", () => {
    expect(() => extractInlineReportImages(
      '<p>Este informe tiene contenido suficiente para su revisión clínica.</p><img src="data:image/png;base64,invalid!">',
    )).toThrow("formato válido");
  });
});
