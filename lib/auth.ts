import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, SESSION_DURATION_MS } from "@/lib/session-cookie";

const scryptAsync = promisify(scrypt);

export type AdminIdentity = {
  id: string;
  email: string;
  mustChangePassword: boolean;
  roles: string[];
  permissions: string[];
  professionalId?: string;
};

export type PortalIdentity = {
  id: string;
  email: string;
  roles: string[];
  permissions: string[];
  guardianId?: string;
  professionalId?: string;
  professional?: {
    firstName: string;
    lastName: string;
    title: string;
    biography: string | null;
    profilePhoto: string | null;
    specialties: { name: string }[];
  };
};

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [algorithm, salt, hash] = storedHash.split(":");
  if (algorithm !== "scrypt" || !salt || !hash) return false;

  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
  const storedKey = Buffer.from(hash, "hex");
  return storedKey.length === derivedKey.length && timingSafeEqual(storedKey, derivedKey);
}

export async function createAdminSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: { id: createHash("sha256").update(token).digest("hex"), userId, expiresAt },
  });

  return { token, expiresAt };
}

export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const sessionId = createHash("sha256").update(token).digest("hex");
  const session = await prisma.session.findFirst({
    where: {
      id: sessionId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
      user: { status: "ACTIVE" },
    },
    select: {
      user: {
        select: {
          id: true,
          email: true,
          mustChangePassword: true,
          professional: { select: { id: true } },
          roles: {
            select: {
              role: {
                select: {
                  name: true,
                  permissions: {
                    select: { permission: { select: { key: true } } },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!session) return null;
  await prisma.session.update({
    where: { id: sessionId },
    data: { expiresAt: new Date(Date.now() + SESSION_DURATION_MS) },
  });

  const roles = [...new Set(session.user.roles.map(({ role }) => role.name))];
  const permissions = [
    ...new Set(
      session.user.roles.flatMap(({ role }) =>
        role.permissions.map(({ permission }) => permission.key),
      ),
    ),
  ];

  return {
    id: session.user.id,
    email: session.user.email,
    mustChangePassword: session.user.mustChangePassword,
    roles,
    permissions,
    professionalId: session.user.professional?.id,
  };
}

export async function requireAdminPermission(permission: string) {
  const identity = await getAdminIdentity();
  if (!identity || !identity.permissions.includes(permission)) {
    return null;
  }
  return identity;
}

export async function requireAdminAnyPermission(...permissions: string[]) {
  const identity = await getAdminIdentity();
  if (!identity || !permissions.some((permission) => identity.permissions.includes(permission))) {
    return null;
  }
  return identity;
}

export async function getPortalIdentity(): Promise<PortalIdentity | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const sessionId = createHash("sha256").update(token).digest("hex");
  const session = await prisma.session.findFirst({
    where: {
      id: sessionId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
      user: { status: "ACTIVE" },
    },
    select: {
      user: {
        select: {
          id: true,
          email: true,
          guardian: { select: { id: true } },
          professional: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              title: true,
              biography: true,
              profilePhoto: true,
              specialties: { select: { specialty: { select: { name: true } } } },
            },
          },
          roles: {
            select: {
              role: {
                select: {
                  name: true,
                  permissions: { select: { permission: { select: { key: true } } } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!session) return null;
  await prisma.session.update({
    where: { id: sessionId },
    data: { expiresAt: new Date(Date.now() + SESSION_DURATION_MS) },
  });

  return {
    id: session.user.id,
    email: session.user.email,
    roles: session.user.roles.map(({ role }) => role.name),
    permissions: [...new Set(session.user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.key)))],
    guardianId: session.user.guardian?.id,
    professionalId: session.user.professional?.id,
    professional: session.user.professional ? {
      firstName: session.user.professional.firstName,
      lastName: session.user.professional.lastName,
      title: session.user.professional.title,
      biography: session.user.professional.biography,
      profilePhoto: session.user.professional.profilePhoto,
      specialties: session.user.professional.specialties.map(({ specialty }) => ({ name: specialty.name })),
    } : undefined,
  };
}

export async function revokeAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const sessionId = createHash("sha256").update(token).digest("hex");
    await prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}
