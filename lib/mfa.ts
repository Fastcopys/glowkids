import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { generateSecret, generateURI, verifySync } from "otplib";

function getKey() {
  const secret = process.env.MFA_ENCRYPTION_KEY;
  if (!secret || secret.length < 32) {
    throw new Error("MFA_ENCRYPTION_KEY debe tener al menos 32 caracteres.");
  }
  return createHash("sha256").update(secret).digest();
}

export function encryptSecret(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return `${iv.toString("base64url")}:${cipher.getAuthTag().toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function decryptSecret(value: string) {
  const [ivValue, tagValue, encryptedValue] = value.split(":");
  if (!ivValue || !tagValue || !encryptedValue) throw new Error("Secreto MFA inválido.");
  const decipher = createDecipheriv("aes-256-gcm", getKey(), Buffer.from(ivValue, "base64url"));
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encryptedValue, "base64url")), decipher.final()]).toString("utf8");
}

export function createMfaSecret(email: string) {
  const secret = generateSecret();
  return {
    secret,
    uri: generateURI({ issuer: "GlowKids", label: email, secret }),
  };
}

export function verifyMfaCode(secret: string, code: string) {
  return verifySync({ token: code, secret }).valid;
}
