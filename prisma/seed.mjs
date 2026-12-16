import { PrismaClient } from "@prisma/client";
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";

const prisma = new PrismaClient();
const scryptAsync = promisify(scrypt);

const permissions = [
  ["dashboard.view", "Ver resumen operativo"],
  ["appointments.view", "Ver citas"],
  ["appointments.update", "Actualizar citas"],
  ["appointments.create", "Crear citas"],
  ["audit.view", "Ver auditoría"],
  ["family.view", "Ver información autorizada de familia"],
  ["therapy.view", "Ver pacientes asignados"],
  ["therapy.update", "Registrar evolución terapéutica"],
  ["therapy.manage", "Gestionar pacientes y planes terapéuticos"],
  ["payments.view", "Ver pagos"],
  ["payments.update", "Registrar pagos"],
  ["content.view", "Ver contenido"],
  ["content.update", "Gestionar contenido"],
  ["users.view", "Ver usuarios"],
  ["users.update", "Gestionar usuarios"],
  ["specialties.manage", "Gestionar especialidades y profesionales"],
  ["family.appointments.view", "Ver citas familiares"],
  ["family.documents.view", "Ver documentos familiares"],
  ["family.reports.view", "Ver informes aprobados de los niños asociados"],
  ["reports.approve", "Aprobar informes de avance clínico"],
  ["reports.export", "Exportar datos operativos"],
];

const roles = [
  ["Superadministrador", permissions.map(([key]) => key)],
  ["Administrador", ["dashboard.view", "appointments.view", "appointments.create", "appointments.update", "audit.view", "payments.view", "payments.update", "content.view", "content.update", "specialties.manage", "reports.export"]],
  ["Recepción", ["dashboard.view", "appointments.view", "appointments.create", "appointments.update"]],
  ["Cliente", ["family.view", "family.appointments.view", "family.documents.view", "family.reports.view"]],
  ["Trabajador", ["dashboard.view", "appointments.view", "therapy.view", "therapy.update"]],
];

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scryptAsync(password, salt, 64);
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email) {
    throw new Error("Configura ADMIN_EMAIL antes del seed.");
  }

  const [legacyWorkerRole, workerRole] = await Promise.all([
    prisma.role.findUnique({ where: { name: "Terapeuta" }, select: { id: true } }),
    prisma.role.findUnique({ where: { name: "Trabajador" }, select: { id: true } }),
  ]);
  if (legacyWorkerRole && !workerRole) {
    await prisma.role.update({ where: { id: legacyWorkerRole.id }, data: { name: "Trabajador" } });
  } else if (legacyWorkerRole && workerRole) {
    await prisma.$transaction(async (transaction) => {
      const [legacyUsers, legacyPermissions] = await Promise.all([
        transaction.userRole.findMany({ where: { roleId: legacyWorkerRole.id }, select: { userId: true } }),
        transaction.rolePermission.findMany({ where: { roleId: legacyWorkerRole.id }, select: { permissionId: true } }),
      ]);
      await transaction.userRole.createMany({
        data: legacyUsers.map(({ userId }) => ({ userId, roleId: workerRole.id })),
        skipDuplicates: true,
      });
      await transaction.rolePermission.createMany({
        data: legacyPermissions.map(({ permissionId }) => ({ permissionId, roleId: workerRole.id })),
        skipDuplicates: true,
      });
      await transaction.role.delete({ where: { id: legacyWorkerRole.id } });
    });
  }

  const [legacyClientRole, clientRole] = await Promise.all([
    prisma.role.findUnique({ where: { name: "Representante" }, select: { id: true } }),
    prisma.role.findUnique({ where: { name: "Cliente" }, select: { id: true } }),
  ]);
  if (legacyClientRole && !clientRole) {
    await prisma.role.update({ where: { id: legacyClientRole.id }, data: { name: "Cliente" } });
  } else if (legacyClientRole && clientRole) {
    await prisma.$transaction(async (transaction) => {
      const [legacyUsers, legacyPermissions] = await Promise.all([
        transaction.userRole.findMany({ where: { roleId: legacyClientRole.id }, select: { userId: true } }),
        transaction.rolePermission.findMany({ where: { roleId: legacyClientRole.id }, select: { permissionId: true } }),
      ]);
      await transaction.userRole.createMany({
        data: legacyUsers.map(({ userId }) => ({ userId, roleId: clientRole.id })),
        skipDuplicates: true,
      });
      await transaction.rolePermission.createMany({
        data: legacyPermissions.map(({ permissionId }) => ({ permissionId, roleId: clientRole.id })),
        skipDuplicates: true,
      });
      await transaction.role.delete({ where: { id: legacyClientRole.id } });
    });
  }

  await prisma.permission.createMany({
    data: permissions.map(([key, description]) => ({ key, description })),
    skipDuplicates: true,
  });

  for (const [roleName, permissionKeys] of roles) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: { description: `${roleName} de GlowKids` },
      create: { name: roleName, description: `${roleName} de GlowKids` },
    });

    const rolePermissions = await prisma.permission.findMany({
      where: { key: { in: permissionKeys } },
      select: { id: true },
    });
    await prisma.rolePermission.createMany({
      data: rolePermissions.map(({ id }) => ({ roleId: role.id, permissionId: id })),
      skipDuplicates: true,
    });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    if (!password || password.length < 12) {
      throw new Error("Configura ADMIN_PASSWORD (mínimo 12 caracteres) para crear el usuario inicial.");
    }
    const role = await prisma.role.findUniqueOrThrow({ where: { name: "Superadministrador" } });
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
      },
    });
    await prisma.userRole.create({ data: { userId: user.id, roleId: role.id } });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
