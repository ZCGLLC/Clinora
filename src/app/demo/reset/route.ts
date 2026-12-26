import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/config";

export async function GET(request: Request) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "http";
  const base = host ? `${proto}://${host}` : request.url;
  if (!isDemoMode()) {
    return NextResponse.redirect(new URL("/login", base));
  }
  return NextResponse.redirect(new URL("/", base));
}
