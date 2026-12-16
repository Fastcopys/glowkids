"use client";

import { FormEvent, useState } from "react";
import { AdminDialog } from "@/components/admin-dialog";
import { CollapsibleAdminForm } from "@/components/collapsible-admin-form";
import { statusLabel } from "@/lib/status-labels";

type Role = { id: string; name: string };
type Guardian = { id: string; firstName: string; lastName: string; phone: string; email: string | null };
type Patient = { id: string; firstName: string; lastName: string };
type Specialty = { id: string; name: string };
type User = {
  id: string;
  email: string;
  status: string;
  mustChangePassword: boolean;
  professional: { id: string } | null;
  guardian: { id: string } | null;
  roles: { role: Role }[];
};

export function UserManager({ roles, guardians, patients, specialties, canManage, initialUsers }: { roles: Role[]; guardians: Guardian[]; patients: Patient[]; specialties: Specialty[]; canManage: boolean; initialUsers: User[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [guardianOptions, setGuardianOptions] = useState(guardians);
  const [newRoleId, setNewRoleId] = useState("");
  const [message, setMessage] = useState("");
  const clientRoleId = roles.find((role) => role.name === "Cliente" || role.name === "Representante")?.id;
  const selectedRole = roles.find((role) => role.id === newRoleId);
  const isWorkerRole = selectedRole?.name === "Trabajador" || selectedRole?.name === "Terapeuta";

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const response = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
    });
    const result = (await response.json()) as { error?: string; message?: string; user?: User };
    if (!response.ok) {
      setMessage(result.error ?? "No fue posible crear el usuario.");
      return;
    }
    if (result.user) {
      setUsers((current) => [result.user!, ...current]);
      if (result.user.guardian) setGuardianOptions((current) => current.filter((guardian) => guardian.id !== result.user?.guardian?.id));
    }
    form.reset();
    setNewRoleId("");
    setMessage(result.message ?? "Usuario creado.");
  }

  async function updateUser(event: FormEvent<HTMLFormElement>, userId: string, close: () => void) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const password = String(values.get("password") ?? "");
    const response = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: values.get("email"),
        roleId: values.get("roleId"),
        ...(values.get("roleId") === clientRoleId && values.get("guardianId") ? { guardianId: values.get("guardianId") } : {}),
        ...(password ? { password } : {}),
      }),
    });
    const result = (await response.json()) as { error?: string; message?: string; user?: User };
    if (!response.ok) {
      setMessage(result.error ?? "No fue posible actualizar el usuario.");
      return;
    }
    if (result.user) {
      setUsers((current) => current.map((item) => item.id === userId ? result.user! : item));
      if (result.user.guardian) setGuardianOptions((current) => current.filter((guardian) => guardian.id !== result.user?.guardian?.id));
    }
    setMessage(result.message ?? "Usuario actualizado.");
    close();
  }

  async function updateStatus(userId: string, status: string) {
    const response = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const result = (await response.json()) as { error?: string; user?: User };
    if (!response.ok) {
      setMessage(result.error ?? "No fue posible actualizar el estado.");
      return;
    }
    if (result.user) setUsers((current) => current.map((user) => user.id === userId ? result.user! : user));
  }

  async function deleteUser(user: User) {
    if (!window.confirm(`¿Eliminar la cuenta ${user.email}? Esta acción no se puede deshacer.`)) return;
    const response = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
    const result = (await response.json()) as { error?: string; message?: string };
    if (!response.ok) {
      setMessage(result.error ?? "No fue posible eliminar el usuario.");
      return;
    }
    setUsers((current) => current.filter((item) => item.id !== user.id));
    setMessage(result.message ?? "Usuario eliminado.");
  }

  return (
    <div className="schedule-layout schedule-layout-list-only">
      {canManage && <CollapsibleAdminForm buttonLabel="Crear usuario" title="Crear usuario">
        <form className="admin-password-form schedule-form" onSubmit={createUser}>
          <label>Correo<input name="email" type="email" required maxLength={150} /></label>
          <label>Contraseña temporal<input name="password" type="password" required minLength={12} maxLength={200} /></label>
          <label>Rol<select name="roleId" required value={newRoleId} onChange={(event) => setNewRoleId(event.target.value)}><option value="" disabled>Selecciona</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label>
          {newRoleId === clientRoleId && <>
            <label>Niño<select name="patientId" required disabled={patients.length === 0} defaultValue=""><option value="" disabled>Selecciona el niño</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.firstName} {patient.lastName}</option>)}</select>{patients.length === 0 && <small>Primero registra al niño en Pacientes.</small>}</label>
            <label>Nombres del padre o madre<input name="guardianFirstName" required minLength={2} maxLength={80} /></label>
            <label>Apellidos del padre o madre<input name="guardianLastName" required minLength={2} maxLength={80} /></label>
            <label>Teléfono del padre o madre<input name="guardianPhone" type="tel" required pattern="[+0-9 ()-]{7,20}" /></label>
          </>}
          {isWorkerRole && <>
            <label>Nombres del trabajador<input name="firstName" required minLength={2} maxLength={80} /></label>
            <label>Apellidos del trabajador<input name="lastName" required minLength={2} maxLength={80} /></label>
            <label>Cargo profesional<input name="title" required minLength={2} maxLength={120} /></label>
            <label>Especialidad<select name="specialtyId" required disabled={specialties.length === 0} defaultValue=""><option value="" disabled>Selecciona una especialidad</option>{specialties.map((specialty) => <option key={specialty.id} value={specialty.id}>{specialty.name}</option>)}</select>{specialties.length === 0 && <small>Primero crea una especialidad.</small>}</label>
          </>}
          <button className="button" type="submit" disabled={(newRoleId === clientRoleId && patients.length === 0) || (isWorkerRole && specialties.length === 0)}>Crear usuario</button>
          <p className="form-status" aria-live="polite">{message}</p>
        </form>
      </CollapsibleAdminForm>}
      <section className="admin-panel">
        <div className="admin-panel-heading"><h2>Usuarios</h2></div>
        {message && <p className="user-manager-message" role="status">{message}</p>}
        {users.length === 0 ? <p className="admin-empty">No hay usuarios.</p> : (
          <div className="admin-table-wrap">
            <table>
              <thead><tr><th>Correo</th><th>Roles</th><th>Perfil vinculado</th><th>Estado</th>{canManage && <th>Acciones</th>}</tr></thead>
              <tbody>{users.map((user) => (
                <tr key={user.id}>
                  <td>{user.email}<small>{user.mustChangePassword ? "Debe cambiar contraseña" : "Contraseña actualizada"}</small></td>
                  <td>{user.roles.map(({ role }) => role.name).join(", ")}</td>
                  <td>{user.professional ? "Trabajador" : user.guardian ? "Cliente" : "Sin vincular"}</td>
                  <td>{statusLabel(user.status)}</td>
                  {canManage && <td>
                    <div className="admin-row-actions">
                      <AdminDialog buttonLabel="Editar" title={`Editar ${user.email}`}>
                        {(close) => <form className="admin-password-form schedule-form" onSubmit={(event) => updateUser(event, user.id, close)}>
                          <label>Correo<input name="email" type="email" required maxLength={150} defaultValue={user.email} /></label>
                          <label>Rol<select name="roleId" required defaultValue={user.roles[0]?.role.id ?? ""}>{roles.filter((role) => user.professional ? role.name === "Trabajador" || role.name === "Terapeuta" : user.guardian ? role.name === "Cliente" || role.name === "Representante" : role.name !== "Trabajador" && role.name !== "Terapeuta").map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label>
                          {!user.guardian && !user.professional && <label>Perfil del cliente <small>(necesario para habilitar el acceso de Cliente)</small><select name="guardianId" defaultValue=""><option value="">Sin vincular</option>{guardianOptions.map((guardian) => <option key={guardian.id} value={guardian.id}>{guardian.firstName} {guardian.lastName} · {guardian.phone}{guardian.email ? ` · ${guardian.email}` : ""}</option>)}</select></label>}
                          <label>Nueva contraseña temporal <small>(opcional; mínimo 12 caracteres)</small><input name="password" type="password" minLength={12} maxLength={200} /></label>
                          <button className="button" type="submit">Guardar cambios</button>
                        </form>}
                      </AdminDialog>
                      <button className="admin-delete-button" type="button" onClick={() => updateStatus(user.id, user.status === "ACTIVE" ? "LOCKED" : "ACTIVE")}>{user.status === "ACTIVE" ? "Bloquear" : "Activar"}</button>
                      <button className="admin-delete-button" type="button" disabled={Boolean(user.professional)} title={user.professional ? "Elimina el trabajador desde la sección Especialidades." : undefined} onClick={() => deleteUser(user)}>{user.professional ? "Ver trabajador" : "Eliminar"}</button>
                    </div>
                  </td>}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
