import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import mammoth from "mammoth";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import sanitizeHtml from "sanitize-html";

const appRequire = createRequire(join(process.cwd(), "package.json"));
GlobalWorkerOptions.workerSrc = pathToFileURL(
  appRequire.resolve("pdfjs-dist/legacy/build/pdf.worker.mjs"),
).href;

export const MAX_REPORT_FILE_SIZE = 15 * 1024 * 1024;
export const MAX_REPORT_CONTENT_SIZE = 24 * 1024 * 1024;
export const MAX_REPORT_EMBEDDED_IMAGE_SIZE = 5 * 1024 * 1024;
export const MAX_REPORT_EMBEDDED_IMAGES_SIZE = 12 * 1024 * 1024;

const allowedReportTags = [
  "p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "strong", "em",
  "b", "i", "u", "br", "hr", "table", "thead", "tbody", "tr", "th", "td",
  "img", "blockquote", "sup", "sub",
];

const allowedReportAttributes: sanitizeHtml.IOptions["allowedAttributes"] = {
  img: ["src", "alt", "width", "height"],
  td: ["colspan", "rowspan"],
  th: ["colspan", "rowspan"],
};

type SourceKind = "pdf" | "docx";

export type ImportedReportImage = {
  id: string;
  mimeType: string;
  extension: string;
  bytes: Buffer;
};

export type ParsedReportDocument = {
  kind: SourceKind;
  mimeType: string;
  structuredContent: string;
  plainText: string;
};

function getSourceKind(fileName: string, bytes: Buffer): SourceKind {
  const extension = fileName.toLowerCase().split(".").pop();
  if (extension === "pdf" && bytes.subarray(0, 5).toString("ascii") === "%PDF-") return "pdf";
  if (
    extension === "docx"
    && bytes[0] === 0x50
    && bytes[1] === 0x4b
    && bytes[2] === 0x03
    && bytes[3] === 0x04
  ) return "docx";
  throw new Error("Sube un archivo PDF válido o un documento Word .docx.");
}

export function reportHtmlToPlainText(html: string) {
  const withLineBreaks = html.replace(/<\/(?:p|h[1-6]|li|tr|section|blockquote)>/gi, "\n");
  return sanitizeHtml(withLineBreaks, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_match, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function sanitizeReportHtml(html: string, allowDataImages = false) {
  const sanitized = sanitizeHtml(html, {
    allowedTags: allowedReportTags,
    allowedAttributes: allowedReportAttributes,
    allowedSchemes: ["http", "https"],
    allowedSchemesByTag: allowDataImages ? { img: ["data"] } : {},
    allowProtocolRelative: false,
  });

  return sanitized.replace(
    /<img\b([^>]*?)\bsrc="(https?:\/\/[^"]*)"([^>]*)>/gi,
    "<img$1$3>",
  );
}

function validateImageBytes(mimeType: string, bytes: Buffer) {
  if (mimeType === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9;
  if (mimeType === "image/gif") return ["GIF87a", "GIF89a"].includes(bytes.subarray(0, 6).toString("ascii"));
  if (mimeType === "image/webp") return bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
}

export function extractInlineReportImages(html: string) {
  const images: ImportedReportImage[] = [];
  let totalImageBytes = 0;
  const structuredContent = sanitizeReportHtml(html, true).replace(
    /<img\b([^>]*?)\bsrc="data:(image\/(?:png|jpeg|gif|webp));base64,([^"]+)"([^>]*)>/gi,
    (_tag, before: string, mimeType: string, encoded: string, after: string) => {
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) {
        throw new Error("Una imagen del informe no tiene un formato válido.");
      }
      const bytes = Buffer.from(encoded, "base64");
      if (
        bytes.length > MAX_REPORT_EMBEDDED_IMAGE_SIZE
        || !validateImageBytes(mimeType, bytes)
        || totalImageBytes + bytes.length > MAX_REPORT_EMBEDDED_IMAGES_SIZE
      ) {
        throw new Error("Una imagen del informe supera los límites o no tiene un formato permitido.");
      }

      totalImageBytes += bytes.length;
      const extension = mimeType === "image/jpeg" ? "jpg" : mimeType.split("/")[1];
      const id = randomUUID();
      images.push({ id, mimeType, extension, bytes });
      return `<img${before}src="/api/portal/therapy/reports/files/${id}"${after}>`;
    },
  );
  return { structuredContent, images, plainText: reportHtmlToPlainText(structuredContent) };
}

export function getReferencedReportImageIds(html: string) {
  return [...html.matchAll(/src="\/api\/portal\/therapy\/reports\/files\/([0-9a-f-]{36})"/gi)]
    .map((match) => match[1]);
}

function paragraphHtml(line: string) {
  const escaped = line
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const isHeading = line.length < 100
    && /^[A-ZÁÉÍÓÚÜÑ0-9\s:.,()-]+$/.test(line)
    && /[A-ZÁÉÍÓÚÜÑ]/.test(line);
  const isBullet = /^(?:[•●▪◦*-]|\d+[.)])\s*/.test(line);
  if (isHeading) return `<h2>${escaped}</h2>`;
  if (isBullet) return `<p>${escaped.replace(/^(?:[•●▪◦*-]|\d+[.)])\s*/, "• ")}</p>`;
  return `<p>${escaped}</p>`;
}

async function parsePdf(bytes: Buffer) {
  const loadingTask = getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: true,
    verbosity: 0,
  });
  const pdf = await loadingTask.promise;

  try {
    if (pdf.numPages > 100) throw new Error("El PDF supera el límite de 100 páginas.");
    const pages: string[] = [];
    const plainTextPages: string[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const lineMap = new Map<number, { x: number; text: string }[]>();

      for (const item of textContent.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        const x = Math.round(item.transform[4]);
        const y = Math.round(item.transform[5]);
        const line = lineMap.get(y) ?? [];
        line.push({ x, text: item.str });
        lineMap.set(y, line);
      }

      const lines = [...lineMap.entries()]
        .sort(([leftY], [rightY]) => rightY - leftY)
        .map(([, line]) => line
          .sort((left, right) => left.x - right.x)
          .map(({ text }) => text)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim())
        .filter(Boolean);

      if (lines.join("\n").length > 250_000) {
        throw new Error("El informe contiene demasiado texto para procesarlo.");
      }

      plainTextPages.push(lines.join("\n"));
      pages.push(lines.map(paragraphHtml).join(""));
      page.cleanup();
    }

    return {
      structuredContent: pages.join(""),
      plainText: plainTextPages.join("\n\n").trim(),
    };
  } finally {
    await loadingTask.destroy();
  }
}

export async function parseReportDocument(fileName: string, bytes: Buffer): Promise<ParsedReportDocument> {
  if (bytes.length > MAX_REPORT_FILE_SIZE) {
    throw new Error("El archivo supera el límite de 15 MB.");
  }

  const kind = getSourceKind(fileName, bytes);
  if (kind === "pdf") {
    const parsed = await parsePdf(bytes);
    if (parsed.plainText.length < 20) {
      throw new Error("No se pudo extraer texto del PDF. Si es un escaneo, vuelve a guardarlo con reconocimiento de texto (OCR) o envía un DOCX.");
    }
    return { kind, mimeType: "application/pdf", ...parsed };
  }

  const options = {
    externalFileAccess: false,
    convertImage: mammoth.images.imgElement(async (image) => {
      if (!["image/png", "image/jpeg", "image/gif", "image/webp"].includes(image.contentType)) {
        return { src: "" };
      }
      const imageBytes = await image.read();
      if (imageBytes.length > MAX_REPORT_EMBEDDED_IMAGE_SIZE) {
        throw new Error("Una imagen del documento supera el límite de 5 MB.");
      }
      return {
        src: `data:${image.contentType};base64,${imageBytes.toString("base64")}`,
      };
    }),
  };
  const [htmlResult, textResult] = await Promise.all([
    mammoth.convertToHtml({ buffer: bytes }, options),
    mammoth.extractRawText({ buffer: bytes }),
  ]);
  if (htmlResult.value.length > MAX_REPORT_CONTENT_SIZE) {
    throw new Error("El contenido extraído supera el límite permitido.");
  }

  const structuredContent = sanitizeReportHtml(htmlResult.value, true);
  const plainText = reportHtmlToPlainText(textResult.value);
  if (plainText.length < 20) throw new Error("No se encontró suficiente texto en el documento Word.");

  const imageBytes = [...structuredContent.matchAll(/src="data:image\/(?:png|jpeg|gif|webp);base64,([^"]+)"/gi)]
    .reduce((sum, match) => sum + Buffer.byteLength(match[1], "base64"), 0);
  if (imageBytes > MAX_REPORT_EMBEDDED_IMAGES_SIZE) {
    throw new Error("Las imágenes extraídas superan el límite total de 12 MB.");
  }

  return { kind, mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", structuredContent, plainText };
}
