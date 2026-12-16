import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaymentManager } from "@/components/payment-manager";
import { requireAdminPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Pagos | Administración GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminPaymentsPage() {
  const identity = await requireAdminPermission("payments.view");
  if (!identity) notFound();
  const [patients, packages, payments] = await Promise.all([
    prisma.patient.findMany({ orderBy: { firstName: "asc" }, select: { id: true, firstName: true, lastName: true } }),
    prisma.package.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, amountUsd: true, status: true, method: true, reference: true, createdAt: true, patient: { select: { firstName: true, lastName: true } } },
    }),
  ]);

  return (
    <section className="admin-content">
      <header className="admin-page-header"><div><p className="eyebrow">Operación financiera</p><h1>Pagos</h1><p>Registro interno de transferencias, efectivo y POS. No se almacenan datos bancarios.</p></div></header>
      <PaymentManager
        patients={patients.map(({ id, firstName, lastName }) => ({ id, name: `${firstName} ${lastName}`.trim() }))}
        packages={packages}
        initialPayments={payments.map((payment) => ({ ...payment, amountUsd: Number(payment.amountUsd), createdAt: payment.createdAt.toISOString() }))}
      />
    </section>
  );
}
