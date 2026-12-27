import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/config";

function sameHostRedirect(request: Request, path: string) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || new URL(request.url).protocol.replace(":", "");
  const base = host ? `${proto}://${host}` : request.url;
  return NextResponse.redirect(new URL(path, base));
}

export async function GET(request: Request) {
  if (!isDemoMode()) {
    return sameHostRedirect(request, "/login");
  }
  const url = new URL(request.url);
  const role = url.searchParams.get("role");
  if (role === "clinic") {
    return sameHostRedirect(request, "/login?email=owner%40dental7.demo");
  }
  if (role === "practitioner") {
    return sameHostRedirect(request, "/login?email=sara.ahmed%40clinova.demo");
  }
  return sameHostRedirect(request, "/login");
}
