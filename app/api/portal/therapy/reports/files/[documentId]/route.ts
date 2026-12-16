import { NextResponse } from "next/server";
import { getAdminIdentity, getPortalIdentity } from "@/lib/auth";
import { readPrivateReportFile } from "@/lib/private-report-files";
import { prisma } from "@/lib/prisma";

const safeMimeTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
]);

export async function GET(request: Request, context: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await context.params;
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      id: true,
      patientId: true,
      objectKey: true,
      mimeType: true,
      name: true,
      visibility: true,
      report: { select: { professionalId: true, approvedAt: true, approvedById: true } },
    },
  });
  if (!document?.report || !safeMimeTypes.has(document.mimeType)) {
    return NextResponse.json({ error: "Documento no encontrado." }, { status: 404 });
  }

  const [admin, portal] = await Promise.all([getAdminIdentity(), getPortalIdentity()]);
  const isAdministrator = Boolean(admin?.roles.includes("Superadministrador"));
  const isAssignedWorker = Boolean(
    portal?.professionalId === document.report.professionalId
    && portal.permissions.includes("therapy.view"),
  );
  let isAuthorizedFamily = false;
  if (
    portal?.guardianId
    && portal.permissions.includes("family.reports.view")
    && document.visibility === "GUARDIAN"
    && document.report.approvedAt
    && document.report.approvedById
  ) {
    const relationship = await prisma.guardianPatientRelationship.findFirst({
      where: {
        guardianId: portal.guardianId,
        patientId: document.patientId,
        verifiedAt: { not: null },
        revokedAt: null,
      },
      select: { patientId: true },
    });
    isAuthorizedFamily = Boolean(relationship);
  }
  if (!isAdministrator && !isAssignedWorker && !isAuthorizedFamily) {
    return NextResponse.json({ error: "Documento no encontrado." }, { status: 404 });
  }

  try {
    const file = await readPrivateReportFile(document.objectKey);
    const forceDownload = new URL(request.url).searchParams.get("download") === "1";
    const disposition = !forceDownload && (document.mimeType === "application/pdf" || document.mimeType.startsWith("image/"))
      ? "inline"
      : "attachment";
    const safeName = document.name.replace(/[\\/\u0000-\u001f\u007f]/g, "_").trim() || "informe";
    const fallbackName = safeName.replace(/[^\x20-\x7e]|[";]/g, "_");
    const encodedName = encodeURIComponent(safeName).replace(/[!'()*]/g, (character) => (
      `%${character.charCodeAt(0).toString(16).toUpperCase()}`
    ));
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": document.mimeType,
        "Content-Length": String(file.byteLength),
        "Content-Disposition": `${disposition}; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (error) {
    console.error("No fue posible leer el archivo privado del informe.", error);
    return NextResponse.json({ error: "El documento no está disponible temporalmente." }, { status: 500 });
  }
}
