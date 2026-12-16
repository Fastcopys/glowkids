import { NextResponse } from "next/server";
import { revokeAdminSession } from "@/lib/auth";

export async function POST() {
  await revokeAdminSession();
  return NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"));
}
