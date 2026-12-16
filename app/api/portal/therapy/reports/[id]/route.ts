import { NextResponse } from "next/server";
import { z } from "zod";
import { getPortalIdentity } from "@/lib/auth";
import { extractInlineReportImages, getReferencedReportImageIds, MAX_REPORT_CONTENT_SIZE, sanitizeReportHtml } from "@/lib/report-import";
import { removePrivateReportFile, savePrivateReportFile } from "@/lib/private-report-files";
import { prisma } from "@/lib/prisma";

const reportUpdateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  content: z.string().trim().min(20).max(30000).optional(),
  structuredContent: z.string().max(MAX_REPORT_CONTENT_SIZE).optional(),
}).refine((data) => data.structuredContent !== undefined || data.content !== undefined);

async function getEditableReport(id: string, professionalId: string) {
  return prisma.report.findFirst({
    where: { id, professionalId, approvedAt: null },
    select: { id: true, patientId: true, therapyPlanId: true },
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await getPortalIdentity();
  if (!identity?.professionalId || !identity.permissions.includes("therapy.update")) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const parsed = reportUpdateSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los datos del informe." }, { status: 422 });
  if (
    parsed.data.structuredContent !== undefined
    && Buffer.byteLength(parsed.data.structuredContent, "utf8") > MAX_REPORT_CONTENT_SIZE
  ) {
    return NextResponse.json({ error: "El contenido del informe supera el límite permitido." }, { status: 413 });
  }

  const { id } = await context.params;
  const report = await getEditableReport(id, identity.professionalId);
  if (!report) return NextResponse.json({ error: "El informe no existe o ya fue aprobado." }, { status: 409 });

  let structuredContent: string | undefined;
  let content = parsed.data.content;
  let newImages: ReturnType<typeof extractInlineReportImages>["images"] = [];
  let imagesToRemove: { id: string; objectKey: string }[] = [];
  if (parsed.data.structuredContent !== undefined) {
    const imported = extractInlineReportImages(sanitizeReportHtml(parsed.data.structuredContent, true));
    if (imported.plainText.length < 20) {
      return NextResponse.json({ error: "El informe debe contener al menos 20 caracteres de texto." }, { status: 422 });
    }

    const referencedIds = [...new Set(getReferencedReportImageIds(imported.structuredContent))];
    const newImageIds = new Set(imported.images.map(({ id: imageId }) => imageId));
    const existingIds = referencedIds.filter((imageId) => !newImageIds.has(imageId));
    const existingImages = await prisma.document.findMany({
      where: { reportId: id, kind: "IMAGE" },
      select: { id: true, objectKey: true },
    });
    if (existingIds.length) {
      const existingImageIds = new Set(existingImages.map(({ id: imageId }) => imageId));
      if (existingIds.some((imageId) => !existingImageIds.has(imageId))) {
        return NextResponse.json({ error: "El contenido incluye una imagen que no pertenece a este informe." }, { status: 422 });
      }
    }
    if (imported.images.length && !report.patientId) {
      return NextResponse.json({ error: "No se pueden guardar imágenes en un informe sin paciente asociado." }, { status: 409 });
    }

    structuredContent = imported.structuredContent;
    content = imported.plainText;
    newImages = imported.images;
    imagesToRemove = existingImages.filter(({ id: imageId }) => !referencedIds.includes(imageId));
  }
  if (!content || content.length < 20) {
    return NextResponse.json({ error: "El informe debe contener al menos 20 caracteres de texto." }, { status: 422 });
  }

  const writtenKeys: string[] = [];
  try {
    const images: {
      id: string;
      patientId: string;
      reportId: string;
      name: string;
      objectKey: string;
      mimeType: string;
      kind: "IMAGE";
      visibility: "PRIVATE";
    }[] = [];
    for (const image of newImages) {
      if (!report.patientId) throw new Error("No se pueden guardar imágenes en un informe sin paciente asociado.");
      const objectKey = await savePrivateReportFile(image.bytes, image.extension);
      writtenKeys.push(objectKey);
      images.push({
        id: image.id,
        patientId: report.patientId,
        reportId: id,
        name: `Imagen añadida.${image.extension}`,
        objectKey,
        mimeType: image.mimeType,
        kind: "IMAGE" as const,
        visibility: "PRIVATE" as const,
      });
    }

    await prisma.$transaction(async (transaction) => {
      await transaction.report.update({
        where: { id },
        data: {
          title: parsed.data.title,
          content,
          ...(structuredContent !== undefined
            ? { structuredContent }
            : parsed.data.content !== undefined
              ? { structuredContent: null }
              : {}),
          version: { increment: 1 },
          correctionRequestedAt: null,
          correctionNote: null,
        },
      });
      if (images.length) await transaction.document.createMany({ data: images });
      if (imagesToRemove.length) {
        await transaction.document.deleteMany({
          where: { id: { in: imagesToRemove.map(({ id: imageId }) => imageId) }, reportId: id, kind: "IMAGE" },
        });
      }
      await transaction.auditLog.create({
        data: {
          actorId: identity.id,
          action: "PROGRESS_REPORT_UPDATED",
          entity: "Report",
          entityId: id,
          metadata: { patientId: report.patientId, therapyPlanId: report.therapyPlanId },
        },
      });
    });
  } catch (error) {
    await Promise.all(writtenKeys.map((key) => removePrivateReportFile(key).catch((cleanupError: unknown) => {
      console.error("No fue posible limpiar una imagen temporal del informe.", cleanupError);
    })));
    if (error instanceof Error && /límite|formato|imagen|texto/.test(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    console.error("No fue posible actualizar el informe.", error);
    return NextResponse.json({ error: "No fue posible actualizar el informe." }, { status: 500 });
  }

  try {
    await Promise.all(imagesToRemove.map(({ objectKey }) => removePrivateReportFile(objectKey)));
  } catch (error) {
    console.error("No fue posible limpiar imágenes reemplazadas del informe.", error);
    return NextResponse.json({ error: "El informe se actualizó, pero no fue posible limpiar algunas imágenes anteriores." }, { status: 500 });
  }

  return NextResponse.json({ message: "Informe actualizado." });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await getPortalIdentity();
  if (!identity?.professionalId || !identity.permissions.includes("therapy.update")) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const { id } = await context.params;
  const report = await prisma.report.findFirst({
    where: { id, professionalId: identity.professionalId, approvedAt: null },
    select: {
      id: true,
      patientId: true,
      therapyPlanId: true,
      documents: { select: { objectKey: true } },
    },
  });
  if (!report) return NextResponse.json({ error: "El informe no existe o ya fue aprobado." }, { status: 409 });

  await prisma.$transaction(async (transaction) => {
    await transaction.document.deleteMany({ where: { reportId: id } });
    await transaction.report.delete({ where: { id } });
    await transaction.auditLog.create({
      data: {
        actorId: identity.id,
        action: "PROGRESS_REPORT_DELETED_BY_WORKER",
        entity: "Report",
        entityId: id,
        metadata: { patientId: report.patientId, therapyPlanId: report.therapyPlanId },
      },
    });
  });

  try {
    await Promise.all(report.documents.map(({ objectKey }) => removePrivateReportFile(objectKey)));
  } catch (error) {
    console.error("No fue posible limpiar todos los archivos del informe eliminado.", error);
    return NextResponse.json({ error: "El informe se eliminó, pero algunos archivos privados no pudieron limpiarse." }, { status: 500 });
  }

  return NextResponse.json({ message: "Informe eliminado." });
}
