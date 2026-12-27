"use client";

import { useState, useTransition } from "react";
import { applyToOpportunity } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ApplyForm({ opportunityId, existing }: { opportunityId: string; existing?: boolean }) {
  const [coverMessage, setCoverMessage] = useState("");
  const [proposedCompensation, setProposedCompensation] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
      <h3 className="font-semibold text-[#102A36]">{existing ? "Your Application" : "Apply For This Opportunity"}</h3>
      <div className="mt-4 space-y-3">
        <div>
          <Label>Cover message</Label>
          <Textarea className="mt-1.5" value={coverMessage} onChange={(e) => setCoverMessage(e.target.value)} />
        </div>
        <div>
          <Label>Proposed compensation (PKR, optional)</Label>
          <Input className="mt-1.5" type="number" value={proposedCompensation} onChange={(e) => setProposedCompensation(e.target.value)} />
        </div>
        {existing ? (
          <a className="inline-flex h-11 items-center rounded-xl bg-[#102A36] px-4 text-sm text-white" href="/dashboard/practitioner/applications">View application</a>
        ) : (
        <Button
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await applyToOpportunity({
                opportunityId,
                coverMessage,
                proposedCompensation: proposedCompensation ? Number(proposedCompensation) : undefined,
              }).catch(() => ({ success: false, error: "We could not confirm whether the application was sent. Reload the page to check." }));
              setMessage(result.success ? "Application submitted." : result.error || "Failed");
            })
          }
        >
          {pending ? "Submitting…" : "Submit application"}
        </Button>
        )}
        {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
      </div>
    </div>
  );
}
