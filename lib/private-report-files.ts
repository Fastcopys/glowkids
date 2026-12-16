import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { randomUUID } from "node:crypto";

function storageDirectory() {
  return resolve(/*turbopackIgnore: true*/ process.env.PRIVATE_REPORT_STORAGE_DIR ?? join(process.cwd(), "private-report-storage"));
}

function resolveStoragePath(objectKey: string) {
  if (!/^[0-9a-f-]{36}\.(?:pdf|docx|png|jpe?g|gif|webp)$/i.test(objectKey)) {
    throw new Error("La referencia del archivo no es válida.");
  }
  const directory = storageDirectory();
  const filePath = resolve(directory, objectKey);
  if (!filePath.startsWith(`${directory}${sep}`)) throw new Error("La ruta del archivo no es válida.");
  return filePath;
}

export async function savePrivateReportFile(bytes: Buffer, extension: string) {
  const objectKey = `${randomUUID()}.${extension}`;
  const directory = storageDirectory();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(resolveStoragePath(objectKey), bytes, { flag: "wx", mode: 0o600 });
  return objectKey;
}

export async function readPrivateReportFile(objectKey: string) {
  return readFile(/*turbopackIgnore: true*/ resolveStoragePath(objectKey));
}

export async function removePrivateReportFile(objectKey: string) {
  await rm(resolveStoragePath(objectKey), { force: true });
}
