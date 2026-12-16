import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getPortalIdentity } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Documentos familiares | GlowKids", robots: { index: false, follow: false } };
export const instant = false;

export default async function FamilyDocumentsPage() {
  const identity = await getPortalIdentity();
  if (!identity?.guardianId) redirect("/login");
  if (!identity.permissions.includes("family.documents.view")) notFound();
  const relationships = await prisma.guardianPatientRelationship.findMany({
    where: { guardianId: identity.guardianId, verifiedAt: { not: null }, revokedAt: null },
    select: { patientId: true },
  });
  const documents = await prisma.document.findMany({
    where: {
      patientId: { in: relationships.map(({ patientId }) => patientId) },
      visibility: "GUARDIAN",
      OR: [
        { reportId: null },
        { report: { is: { approvedAt: { not: null }, approvedById: { not: null } } } },
      ],
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, createdAt: true },
  });

  return <section className="portal-content"><header className="portal-page-header"><p className="eyebrow">Portal de familias</p><h1>Documentos autorizados</h1></header><section className="portal-panel">{documents.length === 0 ? <p className="admin-empty">No hay documentos disponibles.</p> : <div className="admin-table-wrap"><table><thead><tr><th>Documento</th><th>Fecha</th></tr></thead><tbody>{documents.map((document) => <tr key={document.id}><td>{document.name}</td><td>{new Intl.DateTimeFormat("es-EC", { dateStyle: "medium" }).format(document.createdAt)}</td></tr>)}</tbody></table></div>}</section></section>;
}
