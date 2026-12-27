import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Sign in required", { status: 401 });
  const { id } = await context.params;
  const store = await getDemoStore();
  const file = (store.privateFiles || []).find((item) => item.id === id);
  if (!file) return new Response("Not found", { status: 404 });
  const admin = session.roles.includes("admin");
  if (file.ownerUserId !== session.userId && !admin) return new Response("Not found", { status: 404 });
  const bytes = Buffer.from(file.contentBase64, "base64");
  return new Response(bytes, {
    headers: {
      "content-type": ["application/pdf", "image/png", "image/jpeg", "text/plain"].includes(file.mimeType)
        ? file.mimeType
        : "application/octet-stream",
      "content-disposition": `inline; filename="${file.fileName}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
