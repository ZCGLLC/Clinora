import { headers } from "next/headers";
import { localMailCaptureEnabled } from "@/lib/config";
import { getDemoStore } from "@/lib/demo/store";

export const metadata = { title: "Local mail" };

function isLocalHost(host: string): boolean {
  const name = host.split(":")[0];
  return name === "localhost" || name === "127.0.0.1";
}

export default async function LocalMailPage() {
  const host = (await headers()).get("host") || "";
  if (!localMailCaptureEnabled() || !isLocalHost(host)) {
    return <main className="container-page py-16 text-sm text-[#64748B]">Local mail capture is available only on the local test server.</main>;
  }
  const store = await getDemoStore();
  const mail = [...(store.localMail ?? [])].reverse();
  return (
    <main className="container-page space-y-4 py-16">
      <h1 className="text-2xl font-semibold text-[#102A36]">Local Mail Capture</h1>
      <p className="text-sm text-[#64748B]">Synthetic messages for local testing. No email leaves this server.</p>
      {mail.length === 0 ? <p className="text-sm text-[#64748B]">No captured messages.</p> : null}
      {mail.map((item) => (
        <article key={item.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4 text-sm">
          <p className="font-medium text-[#102A36]">{item.subject}</p>
          <p className="text-[#64748B]">{item.email}</p>
          <a className="mt-2 inline-block text-[#087F78] hover:underline" href={item.href}>{item.href}</a>
        </article>
      ))}
    </main>
  );
}
