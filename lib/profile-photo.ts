type ProfilePhotoResult = { dataUrl?: string; error?: string };

export async function encodeProfilePhoto(file: FormDataEntryValue | null): Promise<ProfilePhotoResult> {
  if (file === null) return { dataUrl: undefined as string | undefined };
  if (!(file instanceof File)) return { error: "El archivo de foto no es válido." };
  if (file.size === 0) return { dataUrl: undefined as string | undefined };
  if (file.size > 2 * 1024 * 1024) return { error: "La foto debe pesar menos de 2 MB." };

  const bytes = Buffer.from(await file.arrayBuffer());
  const isJpeg = file.type === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = file.type === "image/png" && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = file.type === "image/webp" && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (!isJpeg && !isPng && !isWebp) {
    return { error: "Usa una imagen JPG, PNG o WebP válida." };
  }
  return { dataUrl: `data:${file.type};base64,${bytes.toString("base64")}` };
}
