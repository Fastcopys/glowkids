import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const specialties = await prisma.specialty.findMany({
      where: { isPublished: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ specialties });
  } catch (error) {
    console.error("No fue posible cargar las opciones públicas.", error);
    return NextResponse.json(
      { error: "La agenda no está disponible temporalmente." },
      { status: 503 },
    );
  }
}
