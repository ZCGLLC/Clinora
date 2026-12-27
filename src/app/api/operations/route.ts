import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { findOperation } from "@/lib/network/operations";

export async function GET(request: Request) {
  const session = await getSession();
  const headers = { "cache-control": "private, no-store" };
  if (!session) return Response.json({ error: "Sign in required." }, { status: 401, headers });
  const key = new URL(request.url).searchParams.get("key") || "";
  if (!key || key.length > 200) return Response.json({ error: "Missing operation." }, { status: 400, headers });
  const operation = findOperation(await getDemoStore(), session.userId, key);
  return Response.json(operation ? { saved: true, id: operation.id } : { saved: false }, { headers });
}
