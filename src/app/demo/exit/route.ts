import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { clearSession } from "@/lib/auth/session";
import { demoWorkspaceCookie } from "@/lib/demo/store";

function sameHostRedirect(request: Request, path: string) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || new URL(request.url).protocol.replace(":", "");
  const base = host ? `${proto}://${host}` : request.url;
  return NextResponse.redirect(new URL(path, base));
}

export async function GET(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return sameHostRedirect(request, "/");
  }
  await clearSession();
  (await cookies()).delete(demoWorkspaceCookie);
  return sameHostRedirect(request, "/");
}
