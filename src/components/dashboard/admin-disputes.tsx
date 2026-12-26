"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { resolveDisputeAction, setDemoClockAction } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";
import type { DealRecord } from "@/lib/deals/types";

export function AdminDisputes({ deals }: { deals: DealRecord[] }) {
  const router = useRouter();
  const [note, setNote] = useState("Demonstration resolution.");
  const [earned, setEarned] = useState("10000");
  const [clock, setClock] = useState("");
  const [message, setMessage] = useState("");
  const open = deals.filter((deal) => deal.status === "disputed");
  return (
    <div className="space-y-4">
      <form
        className="rounded-2xl border border-[#E5EAE9] bg-white p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void setDemoClockAction(clock).then((result) => {
            setMessage(result.success ? "Demo clock updated." : result.error || "Clock was not updated.");
            router.refresh();
          });
        }}
      >
        <label className="text-sm text-[#102A36]">
          Demo clock (ISO time)
          <input className="mt-1 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={clock} onChange={(event) => setClock(event.target.value)} />
        </label>
        <Button className="mt-2" type="submit">Set demo clock</Button>
      </form>
      {open.length === 0 ? <p className="text-sm text-[#64748B]">No open demonstration disputes.</p> : null}
      {open.map((deal) => (
        <div key={deal.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
          <p className="font-medium text-[#102A36]">{deal.id}</p>
          <label className="mt-2 block text-sm">Resolution note
            <input className="mt-1 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          <label className="mt-2 block text-sm">Earned base for partial settlement (PKR)
            <input className="mt-1 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={earned} onChange={(event) => setEarned(event.target.value)} />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" onClick={() => resolveDisputeAction({ dealId: deal.id, resolution: "release", note }).then(() => router.refresh())}>Release</Button>
            <Button type="button" variant="outline" onClick={() => resolveDisputeAction({ dealId: deal.id, resolution: "refund", note }).then(() => router.refresh())}>Full refund</Button>
            <Button type="button" variant="secondary" onClick={() => resolveDisputeAction({ dealId: deal.id, resolution: "partial", earnedRupees: Number(earned), note }).then(() => router.refresh())}>Partial settlement</Button>
          </div>
        </div>
      ))}
      {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
    </div>
  );
}
