import { NextResponse } from "next/server";
import { getPortalIdentity } from "@/lib/auth";
import { MAX_REPORT_CONTENT_SIZE, MAX_REPORT_FILE_SIZE, parseReportDocument } from "@/lib/report-import";
import { getAssignedTherapyPlan, isTherapyReportWorker } from "@/lib/report-upload";

export const maxDuration = 60;

export async function POST(request: Request) {
  const identity = await getPortalIdentity();
  if (!isTherapyReportWorker(identity)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "No se pudo leer el documento enviado." }, { status: 400 });
  }

  const therapyPlanId = form.get("therapyPlanId");
  const file = form.get("file");
  if (typeof therapyPlanId !== "string" || !(file instanceof File)) {
    return NextResponse.json({ error: "Selecciona un plan y un archivo PDF o DOCX." }, { status: 422 });
  }
  if (file.size > MAX_REPORT_FILE_SIZE) {
    return NextResponse.json({ error: "El archivo supera el límite de 15 MB." }, { status: 413 });
  }

  const plan = await getAssignedTherapyPlan(therapyPlanId, identity.professionalId);
  if (!plan) return NextResponse.json({ error: "Plan terapéutico no asignado." }, { status: 404 });

  try {
    const parsed = await parseReportDocument(file.name, Buffer.from(await file.arrayBuffer()));
    if (Buffer.byteLength(parsed.structuredContent, "utf8") > MAX_REPORT_CONTENT_SIZE) {
      return NextResponse.json({ error: "El contenido extraído supera el límite permitido." }, { status: 413 });
    }
    return NextResponse.json({
      structuredContent: parsed.structuredContent,
      sourceKind: parsed.kind,
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Sube un archivo")) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    if (error instanceof Error && /límite|demasiado|No se pudo extraer|No se encontró/.test(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    console.error("No fue posible preparar el documento del informe.", error);
    return NextResponse.json({ error: "No fue posible interpretar el documento. Revisa el archivo e inténtalo nuevamente." }, { status: 422 });
  }
}
