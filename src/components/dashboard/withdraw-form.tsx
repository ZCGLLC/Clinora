"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { withdrawAction } from "@/lib/actions/deals";
import { guardedWrite, newOperationKey, resilientRead } from "@/lib/network/resilience";
import { Button } from "@/components/ui/button";

export function WithdrawForm() {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const operation = useRef<{ amount: string; key: string } | null>(null);
  return (
    <form
      className="flex flex-col gap-2 rounded-2xl border border-[#E5EAE9] bg-white p-4 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        if (busy) return;
        if (operation.current?.amount !== amount) operation.current = { amount, key: newOperationKey("withdraw") };
        const key = operation.current.key;
        setBusy(true);
        void guardedWrite(
          () => withdrawAction(Number(amount), key),
          () => resilientRead<{ saved: boolean; id?: string }>(`/api/operations?key=${encodeURIComponent(key)}`),
        ).then((outcome) => {
          setBusy(false);
          if (outcome.kind === "not_saved" || outcome.kind === "unknown") {
            setMessage("We could not confirm the withdrawal. Check your balance, or submit again to confirm the same withdrawal.");
            return;
          }
          operation.current = null;
          const result = outcome.kind === "done" ? outcome.result : { success: true, error: undefined };
          setMessage(result.success ? "Simulated withdrawal recorded from available balance only." : result.error || "Withdrawal failed.");
          router.refresh();
        });
      }}
    >
      <label className="flex-1 text-sm text-[#102A36]">
        Simulated withdrawal (PKR)
        <input className="mt-1 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </label>
      <Button type="submit" disabled={busy}>Record withdrawal</Button>
      {message ? <p role="status" className="text-sm text-[#64748B]">{message}</p> : null}
    </form>
  );
}
