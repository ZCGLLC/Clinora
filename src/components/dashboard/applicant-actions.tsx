"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { invitePractitioner, reviewApplication } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

export function ApplicantActions({
  applicationId,
  opportunityId,
  practitionerId,
}: {
  applicationId: string;
  opportunityId: string;
  practitionerId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  function run(action: Promise<{ success: boolean; error?: string }>) {
    startTransition(async () => {
      try {
        const result = await action;
        setError(result.success ? "" : result.error || "The action could not be completed.");
        router.refresh();
      } catch {
        setError("We could not confirm this change. Reload the page to check the application.");
      }
    });
  }
  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={pending} onClick={() => run(reviewApplication(applicationId, "shortlisted"))}>
          Shortlist
        </Button>
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run(reviewApplication(applicationId, "accepted"))}>
          Select and propose terms
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(reviewApplication(applicationId, "declined"))}>
          Decline
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={() =>
            run(invitePractitioner({
              opportunityId,
              practitionerId,
              message: "We would like to invite you to this demonstration assignment.",
            }))
          }
        >
          Invite
        </Button>
      </div>
      {error ? <p className="text-sm text-[#64748B]">{error}</p> : null}
    </div>
  );
}
