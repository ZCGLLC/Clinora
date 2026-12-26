"use client";

import { useTransition } from "react";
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
  const [pending, startTransition] = useTransition();
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Button size="sm" disabled={pending} onClick={() => startTransition(async () => { await reviewApplication(applicationId, "shortlisted"); })}>
        Shortlist
      </Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => startTransition(async () => { await reviewApplication(applicationId, "accepted"); })}>
        Select and propose terms
      </Button>
      <Button size="sm" variant="ghost" disabled={pending} onClick={() => startTransition(async () => { await reviewApplication(applicationId, "declined"); })}>
        Decline
      </Button>
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await invitePractitioner({
              opportunityId,
              practitionerId,
              message: "We would like to invite you to this demonstration assignment.",
            });
          })
        }
      >
        Invite
      </Button>
    </div>
  );
}
