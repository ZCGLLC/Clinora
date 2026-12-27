import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sessionWorkspace } from "@/lib/auth/session";
import { demoWorkspaceCookie, demoWorkspaceExists } from "@/lib/demo/store";

export async function GET(request: Request) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || new URL(request.url).protocol.replace(":", "");
  const base = host ? `${proto}://${host}` : request.url;
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return NextResponse.redirect(new URL("/", base));
  const recorded = await sessionWorkspace();
  if (!recorded || !(await demoWorkspaceExists(recorded))) {
    return NextResponse.redirect(new URL("/login?expired=demo", base));
  }
  const jar = await cookies();
  if (jar.get(demoWorkspaceCookie)?.value === recorded) return NextResponse.redirect(new URL("/login", base));
  jar.set(demoWorkspaceCookie, recorded, {
    httpOnly: true,
    secure: proto === "https",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return NextResponse.redirect(new URL("/dashboard", base));
}
