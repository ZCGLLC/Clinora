import { NextResponse } from "next/server";
import { clearSession } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/config";
import { resetDemoStore } from "@/lib/demo/store";

export async function GET(request: Request) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "http";
  const base = host ? `${proto}://${host}` : request.url;
  if (!isDemoMode()) {
    return NextResponse.redirect(new URL("/login", base));
  }
  const url = new URL(request.url);
  if (url.searchParams.get("confirm") !== "1") {
    return NextResponse.redirect(new URL("/", base));
  }
  await resetDemoStore();
  await clearSession();
  return NextResponse.redirect(new URL("/", base));
}
