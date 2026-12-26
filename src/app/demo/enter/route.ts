import { NextResponse } from "next/server";
import { setSession } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/config";
import { getDemoStore } from "@/lib/demo/store";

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
  if (role !== "practitioner" && role !== "clinic" && role !== "admin") {
    return sameHostRedirect(request, "/login");
  }
  const store = await getDemoStore();
  const email = role === "admin" ? "admin@clinova.demo" : role === "clinic" ? "owner@dental7.demo" : "sara.ahmed@clinova.demo";
  const user = store.users.find((item) => item.email === email);
  if (!user) {
    return sameHostRedirect(request, "/login");
  }
  await setSession({
    ...user,
    activeDashboard: role === "admin" ? "admin" : role === "clinic" ? "clinic" : "practitioner",
  });
  return sameHostRedirect(request, role === "admin" ? "/dashboard/admin" : role === "clinic" ? "/dashboard/clinic" : "/dashboard/practitioner");
}
