"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CollapsibleAdminForm } from "@/components/collapsible-admin-form";
import { statusLabel } from "@/lib/status-labels";

type Guardian = { id: string; firstName: string; lastName: string; phone: string; email: string | null; accountEmail: string | null };
type Professional = { id: string; name: string };
type PendingWorker = { id: string; email: string };
type Specialty = { id: string; name: string };
type Patient = {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  guardians: string[];
  therapyPlans: { id: string; title: string; professionalId: string; professionalName: string; status: string }[];
};

export function PatientManager({
  guardians,
  professionals,
  pendingWorkers,
  specialties,
  patients,
}: {
  guardians: Guardian[];
  professionals: Professional[];
  pendingWorkers: PendingWorker[];
  specialties: Specialty[];
  patients: Patient[];
}) {
  const router = useRouter();
  const [linkPatientId, setLinkPatientId] = useState("");
  const [linkGuardianId, setLinkGuardianId] = useState("");
  const [therapyPatientId, setTherapyPatientId] = useState("");
  const [therapyProfessionalId, setTherapyProfessionalId] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function createPatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible registrar al niño.");
      form.reset();
      setMessage(result.message ?? "Paciente registrado.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setSaving(false);
    }
  }

  async function assignTherapy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/patients/${therapyPatientId}/therapy-plans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ professionalId: therapyProfessionalId, title: new FormData(form).get("title") }),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible asignar la terapia.");
      form.reset();
      setTherapyPatientId("");
      setTherapyProfessionalId("");
      setMessage(result.message ?? "Terapia asignada.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setSaving(false);
    }
  }

  async function removeTherapy(patientId: string, planId: string, title: string) {
    if (!window.confirm(`¿Quitar la terapia "${title}" de este niño?`)) return;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/patients/${patientId}/therapy-plans/${planId}`, {
        method: "DELETE",
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible quitar la terapia.");
      setMessage(result.message ?? "Terapia quitada.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setSaving(false);
    }
  }

  async function completeWorkerProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/professionals/from-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible completar el perfil del trabajador.");
      form.reset();
      setMessage(result.message ?? "Perfil del trabajador completado.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setSaving(false);
    }
  }

  async function linkGuardian(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/patients/${linkPatientId}/guardians`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guardianId: linkGuardianId }),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible vincular el perfil.");
      form.reset();
      setLinkPatientId("");
      setLinkGuardianId("");
      setMessage(result.message ?? "Perfil asociado.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setSaving(false);
    }
  }

  return <div className="schedule-layout schedule-layout-list-only">
    <div className="patient-therapy-actions">
      <CollapsibleAdminForm buttonLabel="Registrar niño" title="Registrar niño">
        <form className="admin-password-form schedule-form" onSubmit={createPatient}>
          <label>Nombres del niño<input name="firstName" required minLength={2} maxLength={80} /></label>
          <label>Apellidos del niño<input name="lastName" required minLength={2} maxLength={80} /></label>
          <label>Fecha de nacimiento<input name="birthDate" type="date" required max={new Date().toISOString().slice(0, 10)} /></label>
          <button className="button" type="submit" disabled={saving}>{saving ? "Guardando..." : "Registrar niño"}</button>
          <p className="form-status" role="status">{message}</p>
        </form>
      </CollapsibleAdminForm>
      <CollapsibleAdminForm buttonLabel="Asignar terapia" title="Asignar terapia a un niño">
        <form className="admin-password-form schedule-form" onSubmit={assignTherapy}>
          <label>Niño<select required value={therapyPatientId} onChange={(event) => setTherapyPatientId(event.target.value)}><option value="" disabled>Selecciona un niño</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.firstName} {patient.lastName}</option>)}</select></label>
          <label>Terapia<input name="title" required minLength={3} maxLength={160} placeholder="Ej. Terapia de lenguaje" /></label>
          <label>Trabajador<select required value={therapyProfessionalId} onChange={(event) => setTherapyProfessionalId(event.target.value)}><option value="" disabled>Selecciona un trabajador</option>{professionals.map((professional) => <option key={professional.id} value={professional.id}>{professional.name}</option>)}</select></label>
          <button className="button" type="submit" disabled={saving || !patients.length || !professionals.length}>{saving ? "Asignando..." : "Asignar terapia"}</button>
          {(!patients.length || !professionals.length) && <p className="form-status">Registra primero al niño y verifica que exista un trabajador activo.</p>}
          <p className="form-status" role="status">{message}</p>
        </form>
      </CollapsibleAdminForm>
    </div>
    {pendingWorkers.length > 0 && <CollapsibleAdminForm buttonLabel="Completar perfil de trabajador" title="Completar perfil de trabajador">
      <form className="admin-password-form schedule-form" onSubmit={completeWorkerProfile}>
        <p className="form-status">Estas cuentas tienen el rol Trabajador, pero aún no tienen perfil profesional para asignar terapias.</p>
        <label>Cuenta de trabajador<select name="userId" required defaultValue=""><option value="" disabled>Selecciona una cuenta</option>{pendingWorkers.map((worker) => <option key={worker.id} value={worker.id}>{worker.email}</option>)}</select></label>
        <label>Nombres<input name="firstName" required minLength={2} maxLength={80} /></label>
        <label>Apellidos<input name="lastName" required minLength={2} maxLength={80} /></label>
        <label>Cargo profesional<input name="title" required minLength={2} maxLength={120} /></label>
        <label>Especialidad<select name="specialtyId" required defaultValue=""><option value="" disabled>Selecciona una especialidad</option>{specialties.map((specialty) => <option key={specialty.id} value={specialty.id}>{specialty.name}</option>)}</select></label>
        <button className="button" type="submit" disabled={saving || specialties.length === 0}>{saving ? "Completando..." : "Completar perfil"}</button>
        {specialties.length === 0 && <p className="form-status">Primero crea una especialidad.</p>}
        <p className="form-status" role="status">{message}</p>
      </form>
    </CollapsibleAdminForm>}
    <CollapsibleAdminForm buttonLabel="Vincular otro padre o madre" title="Asociar un perfil a un niño existente">
      <form className="admin-password-form schedule-form" onSubmit={linkGuardian}>
        <label>Niño<select required value={linkPatientId} onChange={(event) => setLinkPatientId(event.target.value)}><option value="" disabled>Selecciona un niño</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.firstName} {patient.lastName}</option>)}</select></label>
        <label>Perfil del padre o madre<select required value={linkGuardianId} onChange={(event) => setLinkGuardianId(event.target.value)}><option value="" disabled>Selecciona un perfil</option>{guardians.map((guardian) => <option key={guardian.id} value={guardian.id}>{guardian.firstName} {guardian.lastName} · {guardian.phone}{guardian.accountEmail ? ` · ${guardian.accountEmail}` : ""}</option>)}</select></label>
        <button className="button" type="submit" disabled={saving || !patients.length || !guardians.length}>{saving ? "Vinculando..." : "Vincular y verificar"}</button>
        {(!patients.length || !guardians.length) && <p className="form-status">Registra primero un niño y un perfil de padre o madre.</p>}
        <p className="form-status" role="status">{message}</p>
      </form>
    </CollapsibleAdminForm>
    <section className="admin-panel">
      <div className="admin-panel-heading"><h2>Niños y terapias asignadas</h2></div>
      {!patients.length ? <p className="admin-empty">Aún no hay niños registrados.</p> : <div className="admin-table-wrap">
        <table>
          <thead><tr><th>Niño</th><th>Padre o madre asociado</th><th>Terapias</th><th>Acciones</th></tr></thead>
          <tbody>{patients.map((patient) => <tr key={patient.id}>
            <td>{patient.firstName} {patient.lastName}<small>{new Intl.DateTimeFormat("es-EC", { dateStyle: "medium" }).format(new Date(patient.birthDate))}</small></td>
            <td>{patient.guardians.length ? patient.guardians.join(", ") : "Sin representante verificado"}</td>
            <td>{patient.therapyPlans.length ? patient.therapyPlans.map((plan) => <span className="admin-list-item" key={plan.id}>{plan.title}<small>{plan.professionalName} · {statusLabel(plan.status)}</small></span>) : "Sin terapias"}</td>
            <td>{patient.therapyPlans.length ? <div className="patient-therapy-plan-actions">{patient.therapyPlans.map((plan) => <button className="admin-delete-button" key={plan.id} type="button" disabled={saving} onClick={() => removeTherapy(patient.id, plan.id, plan.title)}>Quitar {plan.title}</button>)}</div> : "—"}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>
  </div>;
}
