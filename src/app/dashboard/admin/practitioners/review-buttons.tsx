"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { reviewPractitioner } from "@/lib/actions/admin";
import type { VerificationStatus } from "@/types";

export function PractitionerReviewButtons({
  practitionerId,
}: {
  practitionerId: string;
}) {
  const [pending, startTransition] = useTransition();

  function run(newStatus: VerificationStatus, notes: string) {
    startTransition(async () => {
      await reviewPractitioner({ practitionerId, newStatus, notes });
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        size="sm"
        disabled={pending}
        onClick={() =>
          run("verified", "Manual approval after evidence review.")
        }
      >
        Approve
      </Button>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          run(
            "additional_info_required",
            "Please upload clearer registration evidence.",
          )
        }
      >
        Request info
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() =>
          run("rejected", "Insufficient evidence for verification.")
        }
      >
        Reject
      </Button>
    </div>
  );
}
