"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { reviewClinic } from "@/lib/actions/admin";
import type { VerificationStatus } from "@/types";

export function ClinicReviewButtons({ clinicId }: { clinicId: string }) {
  const [pending, startTransition] = useTransition();

  function run(newStatus: VerificationStatus, notes: string) {
    startTransition(async () => {
      await reviewClinic({ clinicId, newStatus, notes });
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        size="sm"
        disabled={pending}
        onClick={() => run("verified", "Clinic documentation accepted.")}
      >
        Approve
      </Button>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          run("additional_info_required", "Provide establishment licence.")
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
          run("rejected", "Unable to verify authority to list.")
        }
      >
        Reject
      </Button>
    </div>
  );
}
