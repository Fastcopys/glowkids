"use client";

import { useState } from "react";

type Permission = { id: string; key: string; description: string };
type Role = {
  id: string;
  name: string;
  _count: { users: number };
  permissions: { permission: Pick<Permission, "id" | "key"> }[];
};

const permissionGroups: { prefix: string; label: string }[] = [
  { prefix: "dashboard.", label: "Panel" },
  { prefix: "appointments.", label: "Citas" },
  { prefix: "payments.", label: "Pagos" },
  { prefix: "content.", label: "Contenido" },
  { prefix: "specialties.", label: "Especialidades y trabajadores" },
  { prefix: "users.", label: "Usuarios y seguridad" },
  { prefix: "audit.", label: "Auditoría" },
  { prefix: "reports.", label: "Informes" },
  { prefix: "family.", label: "Portal de familias" },
  { prefix: "therapy.", label: "Portal de trabajadores" },
];

export function RolePermissionManager({ roles, permissions }: { roles: Role[]; permissions: Permission[] }) {
  const [rolePermissions, setRolePermissions] = useState<Record<string, Set<string>>>(() =>
    Object.fromEntries(roles.map((role) => [role.id, new Set(role.permissions.map(({ permission }) => permission.id))])),
  );
  const [saving, setSaving] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});

  function togglePermission(roleId: string, permissionId: string, checked: boolean) {
    setRolePermissions((current) => {
      const selected = new Set(current[roleId]);
      if (checked) selected.add(permissionId);
      else selected.delete(permissionId);
      return { ...current, [roleId]: selected };
    });
  }

  async function saveRole(role: Role) {
    setSaving(role.id);
    setMessages((current) => ({ ...current, [role.id]: "" }));
    try {
      const response = await fetch(`/api/admin/roles/${role.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissionIds: [...rolePermissions[role.id]] }),
      });
      const result = await response.json() as { error?: string; message?: string };
      setMessages((current) => ({ ...current, [role.id]: response.ok ? result.message ?? "Permisos actualizados." : result.error ?? "No fue posible guardar los permisos." }));
    } catch {
      setMessages((current) => ({ ...current, [role.id]: "No fue posible conectar con el servidor." }));
    } finally {
      setSaving(null);
    }
  }

  return <div className="role-permission-list">
    {roles.map((role) => {
      const protectedRole = role.name === "Superadministrador";
      const assigned = rolePermissions[role.id] ?? new Set<string>();
      return <section className="admin-panel role-permission-card" key={role.id}>
        <div className="admin-panel-heading">
          <div><h2>{role.name}</h2><p>{role._count.users} cuenta(s) asignada(s){protectedRole ? " · Rol protegido" : ""}</p></div>
          {!protectedRole && <button className="button" type="button" disabled={saving !== null} onClick={() => saveRole(role)}>{saving === role.id ? "Guardando..." : "Guardar permisos"}</button>}
        </div>
        <div className="role-permission-groups">
          {permissionGroups.map((group) => {
            const groupPermissions = permissions.filter((permission) => permission.key.startsWith(group.prefix));
            if (!groupPermissions.length) return null;
            return <fieldset className="role-permission-group" disabled={protectedRole || saving !== null} key={group.prefix}>
              <legend>{group.label}</legend>
              {groupPermissions.map((permission) => <label className="role-permission-option" key={permission.id}>
                <input type="checkbox" checked={assigned.has(permission.id)} onChange={(event) => togglePermission(role.id, permission.id, event.target.checked)} />
                <span><strong>{permission.description}</strong><small>{permission.key}</small></span>
              </label>)}
            </fieldset>;
          })}
        </div>
        {messages[role.id] && <p className="form-status" role="status">{messages[role.id]}</p>}
      </section>;
    })}
  </div>;
}
