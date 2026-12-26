"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { withdrawAction } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";

export function WithdrawForm() {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  return (
    <form
      className="flex flex-col gap-2 rounded-2xl border border-[#E5EAE9] bg-white p-4 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        void withdrawAction(Number(amount), `withdraw:${amount}:${Date.now()}`).then((result) => {
          setMessage(result.success ? "Simulated withdrawal recorded from available balance only." : result.error || "Withdrawal failed.");
          router.refresh();
        });
      }}
    >
      <label className="flex-1 text-sm text-[#102A36]">
        Simulated withdrawal (PKR)
        <input className="mt-1 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </label>
      <Button type="submit">Record withdrawal</Button>
      {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
    </form>
  );
}
