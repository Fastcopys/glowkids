import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPortalIdentity } from "@/lib/auth";
import { extractInlineReportImages, MAX_REPORT_CONTENT_SIZE, MAX_REPORT_FILE_SIZE, parseReportDocument } from "@/lib/report-import";
import { removePrivateReportFile, savePrivateReportFile } from "@/lib/private-report-files";
import { getAssignedTherapyPlan, isTherapyReportWorker } from "@/lib/report-upload";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;

const reportTitleSchema = z.string().trim().min(3).max(160);
const MAX_UPLOAD_REQUEST_SIZE = MAX_REPORT_FILE_SIZE + MAX_REPORT_CONTENT_SIZE + 1024 * 1024;

export async function POST(request: Request) {
  const identity = await getPortalIdentity();
  if (!isTherapyReportWorker(identity)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_REQUEST_SIZE) {
    return NextResponse.json({ error: "El archivo y su contenido extraído superan el límite permitido." }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "No se pudo leer el documento enviado." }, { status: 400 });
  }

  const therapyPlanId = form.get("therapyPlanId");
  const file = form.get("file");
  const titleResult = reportTitleSchema.safeParse(form.get("title"));
  const submittedHtml = form.get("structuredContent");
  if (typeof therapyPlanId !== "string" || !(file instanceof File) || !titleResult.success) {
    return NextResponse.json({ error: "Revisa el título, el plan y el documento del informe." }, { status: 422 });
  }
  if (file.size > MAX_REPORT_FILE_SIZE) {
    return NextResponse.json({ error: "El archivo supera el límite de 15 MB." }, { status: 413 });
  }
  if (typeof submittedHtml === "string" && Buffer.byteLength(submittedHtml, "utf8") > MAX_REPORT_CONTENT_SIZE) {
    return NextResponse.json({ error: "El contenido del informe supera el límite permitido." }, { status: 413 });
  }

  const plan = await getAssignedTherapyPlan(therapyPlanId, identity.professionalId);
  if (!plan) return NextResponse.json({ error: "Plan terapéutico no asignado." }, { status: 404 });

  const writtenKeys: string[] = [];
  try {
    const sourceBytes = Buffer.from(await file.arrayBuffer());
    const parsed = await parseReportDocument(file.name, sourceBytes);
    const reviewedHtml = typeof submittedHtml === "string" && submittedHtml.trim()
      ? submittedHtml
      : parsed.structuredContent;
    const imported = extractInlineReportImages(reviewedHtml);
    if (imported.plainText.length < 20) {
      return NextResponse.json({ error: "El informe debe contener al menos 20 caracteres de texto." }, { status: 422 });
    }

    const sourceExtension = parsed.kind;
    const sourceKey = await savePrivateReportFile(sourceBytes, sourceExtension);
    writtenKeys.push(sourceKey);
    const sourceFileName = file.name
      .replace(/\\/g, "/")
      .split("/")
      .pop()
      ?.replace(/[\u0000-\u001f\u007f]/g, "_")
      .trim()
      .slice(0, 200) || `Documento original.${sourceExtension}`;
    const documents: {
      id: string;
      patientId: string;
      name: string;
      objectKey: string;
      mimeType: string;
      kind: "SOURCE" | "IMAGE";
      visibility: "PRIVATE";
    }[] = [{
      id: randomUUID(),
      patientId: plan.patientId,
      name: sourceFileName,
      objectKey: sourceKey,
      mimeType: parsed.mimeType,
      kind: "SOURCE",
      visibility: "PRIVATE",
    }];

    for (let index = 0; index < imported.images.length; index += 1) {
      const image = imported.images[index];
      const objectKey = await savePrivateReportFile(image.bytes, image.extension);
      writtenKeys.push(objectKey);
      documents.push({
        id: image.id,
        patientId: plan.patientId,
        name: `Imagen incluida ${index + 1}.${image.extension}`,
        objectKey,
        mimeType: image.mimeType,
        kind: "IMAGE",
        visibility: "PRIVATE",
      });
    }

    const report = await prisma.$transaction(async (transaction) => {
      const created = await transaction.report.create({
        data: {
          patientId: plan.patientId,
          therapyPlanId: plan.id,
          professionalId: identity.professionalId,
          title: titleResult.data,
          content: imported.plainText,
          structuredContent: imported.structuredContent,
          documents: { create: documents },
        },
        select: { id: true },
      });
      await transaction.auditLog.create({
        data: {
          actorId: identity.id,
          action: "PROGRESS_REPORT_SUBMITTED",
          entity: "Report",
          entityId: created.id,
          metadata: {
            patientId: plan.patientId,
            therapyPlanId: plan.id,
            sourceKind: parsed.kind,
            documentCount: documents.length,
          },
        },
      });
      return created;
    });

    return NextResponse.json({
      message: "Informe estructurado enviado al Superadministrador para aprobación.",
      reportId: report.id,
    }, { status: 201 });
  } catch (error) {
    await Promise.all(writtenKeys.map((key) => removePrivateReportFile(key).catch((cleanupError: unknown) => {
      console.error("No fue posible limpiar un archivo temporal del informe.", cleanupError);
    })));
    if (error instanceof Error && /límite|formato|imagen|texto|No se pudo extraer|No se encontró|Sube un archivo/.test(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    console.error("No fue posible guardar el informe enviado.", error);
    return NextResponse.json({ error: "No fue posible guardar el informe. Inténtalo nuevamente." }, { status: 500 });
  }
}
