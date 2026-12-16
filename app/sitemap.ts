import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { specialtyPageContentSchema } from "@/lib/specialty-content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const staticRoutes = ["", "/nosotros", "/especialidades", "/evaluacion-inicial", "/equipo", "/orientador", "/talleres", "/preguntas-frecuentes", "/contacto", "/citas", "/privacidad", "/terminos", "/cookies"];
  const specialtyRecords = await prisma.specialty.findMany({ where: { isPublished: true } });
  const specialtyRoutes = specialtyRecords
    .filter((specialty) => specialtyPageContentSchema.safeParse(specialty).success)
    .map((specialty) => `/especialidades/${specialty.slug}`);

  return [...staticRoutes, ...specialtyRoutes].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route.includes("especialidades") ? 0.9 : 0.7,
  }));
}
