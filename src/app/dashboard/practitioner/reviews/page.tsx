import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const practitioner = store.practitioners.find((p) => p.userId === session.userId);
  const reviews = store.reviews.filter((r) => r.toEntityType === "practitioner" && r.toEntityId === practitioner?.id);
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Reviews</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
        </div>
        
        {reviews.length === 0 ? (
          <EmptyState icon={Inbox} title="No reviews yet" description="Published professional reviews will appear here." />
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                <p className="font-medium text-[#102A36]">{r.rating}/5</p>
                <p className="text-sm text-[#64748B]">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
