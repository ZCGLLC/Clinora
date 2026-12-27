import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { messagesVersion } from "@/lib/messages/version";

export async function GET() {
  const session = await getSession();
  const headers = { "cache-control": "private, no-store" };
  if (!session) return Response.json({ error: "Sign in required." }, { status: 401, headers });
  return Response.json({ version: messagesVersion(await getDemoStore(), session.userId) }, { headers });
}
