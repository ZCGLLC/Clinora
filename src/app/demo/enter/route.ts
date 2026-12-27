import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { setSession, getSession } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/config";
import { activeStoreId, createDemoWorkspace, demoWorkspaceCookie, getDemoStore, isDemoWorkspaceId } from "@/lib/demo/store";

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
  if (!isDemoMode()) {
    return sameHostRedirect(request, "/login");
  }
  const url = new URL(request.url);
  const role = url.searchParams.get("role");
  if (role !== "practitioner" && role !== "clinic") {
    return sameHostRedirect(request, "/login");
  }

  const session = await getSession();
  if (session) {
    const store = await getDemoStore();
    const actor = store.users.find((user) => user.id === session.userId);
    if (actor && actor.isDemo === false) {
      return sameHostRedirect(request, session.activeDashboard === "clinic" ? "/dashboard/clinic" : "/dashboard/practitioner");
    }
  }

  const jar = await cookies();
  if (!isDemoWorkspaceId(await activeStoreId())) {
    const workspace = await createDemoWorkspace();
    jar.set(demoWorkspaceCookie, workspace, {
      httpOnly: true,
      secure: request.headers.get("x-forwarded-proto") === "https",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    if ((await activeStoreId()) !== workspace) return sameHostRedirect(request, "/login");
  }

  const store = await getDemoStore();
  const email = role === "clinic" ? "owner@dental7.demo" : "sara.ahmed@clinova.demo";
  const user = store.users.find((item) => item.email === email && item.isDemo);
  if (!user) {
    return sameHostRedirect(request, "/login");
  }
  await setSession({
    ...user,
    activeDashboard: role === "clinic" ? "clinic" : "practitioner",
  });
  return sameHostRedirect(request, role === "clinic" ? "/dashboard/clinic" : "/dashboard/practitioner");
}
