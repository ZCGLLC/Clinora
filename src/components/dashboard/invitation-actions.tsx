"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { respondToInvitation } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

export function InvitationActions({ invitationId, status }: { invitationId: string; status: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  if (status !== "sent") return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Button
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await respondToInvitation(invitationId, "accepted");
            router.refresh();
          })
        }
      >
        Accept invitation
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await respondToInvitation(invitationId, "declined");
            router.refresh();
          })
        }
      >
        Decline
      </Button>
    </div>
  );
}
