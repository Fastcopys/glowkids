"use client";

import { useState } from "react";
import { ReportAuthorAvatar } from "@/components/report-author-avatar";
import { ReportSourceDocuments, StructuredReportContent } from "@/components/structured-report-content";

type Patient = {
  id: string;
  name: string;
  reports: {
    id: string;
    title: string;
    content: string;
    structuredContent: string | null;
    documents: { id: string; name: string; mimeType: string; kind: "SOURCE" | "IMAGE" | "ATTACHMENT" }[];
    createdAt: string;
    approvedAt: string | null;
    professional: { firstName: string; lastName: string; profilePhoto: string | null };
  }[];
};

export function TherapistPatientReports({ patients }: { patients: Patient[] }) {
  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id ?? "");
  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId);

  return (
    <div className="therapist-patient-reports">
      <section className="portal-panel">
        <h2>Pacientes asignados</h2>
        <div className="patient-name-list" role="list">
          {patients.map((patient) => (
            <button
              key={patient.id}
              type="button"
              className={patient.id === selectedPatientId ? "patient-name-button active" : "patient-name-button"}
              aria-pressed={patient.id === selectedPatientId}
              onClick={() => setSelectedPatientId(patient.id)}
            >
              {patient.name}
            </button>
          ))}
        </div>
      </section>

      {selectedPatient && (
        <section className="portal-panel">
          <h2>Informes de avance de {selectedPatient.name}</h2>
          {selectedPatient.reports.length === 0
            ? <p className="admin-empty">Este paciente aún no tiene informes de avance.</p>
            : selectedPatient.reports.map((report) => (
                <article className="family-report" key={report.id}>
                  <div className="report-author-heading">
                    <ReportAuthorAvatar {...report.professional} />
                    <h3>{report.title}</h3>
                  </div>
                  <p>
                    {new Intl.DateTimeFormat("es-EC", { dateStyle: "medium" }).format(new Date(report.createdAt))}
                    {" · "}
                    {report.approvedAt ? "Aprobado" : "Pendiente de aprobación"}
                  </p>
                  <ReportSourceDocuments documents={report.documents} />
                  <StructuredReportContent structuredContent={report.structuredContent} plainText={report.content} sourceDocuments={report.documents} />
                </article>
              ))}
        </section>
      )}
    </div>
  );
}
