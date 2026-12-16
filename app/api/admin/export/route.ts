import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const exportSchema = z.object({ type: z.enum(["appointments", "payments"]) });

function csv(rows: (string | number | null)[][]) {
  return rows.map((row) => row.map((value) => `"${String(value ?? "").replaceAll("\"", "\"\"")}"`).join(",")).join("\n");
}

export async function GET(request: Request) {
  const identity = await requireAdminPermission("reports.export");
  if (!identity) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  const parsed = exportSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Tipo de exportación inválido." }, { status: 422 });

  let rows: (string | number | null)[][] = [];
  if (parsed.data.type === "appointments") {
    const appointments = await prisma.appointment.findMany({
      orderBy: { startsAt: "desc" },
      select: { requestToken: true, startsAt: true, status: true, guardian: { select: { firstName: true, lastName: true, phone: true } }, service: { select: { name: true } } },
    });
    rows = [["Referencia", "Fecha", "Estado", "Representante", "Teléfono", "Servicio"], ...appointments.map((item) => [item.requestToken, item.startsAt.toISOString(), item.status, item.guardian ? `${item.guardian.firstName} ${item.guardian.lastName}` : "", item.guardian?.phone ?? "", item.service.name])];
  } else {
    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, createdAt: true, amountUsd: true, status: true, method: true, reference: true, patient: { select: { firstName: true, lastName: true } } },
    });
    rows = [["Referencia", "Fecha", "Paciente", "Monto", "Estado", "Método"], ...payments.map((item) => [item.id, item.createdAt.toISOString(), `${item.patient.firstName} ${item.patient.lastName}`, Number(item.amountUsd).toFixed(2), item.status, item.method])];
  }

  return new NextResponse(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="glowkids-${parsed.data.type}.csv"`,
    },
  });
}
