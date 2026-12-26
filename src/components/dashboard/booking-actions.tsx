"use client";

import { useTransition } from "react";
import { respondToBooking } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

export function BookingActions({ bookingId }: { bookingId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Button size="sm" disabled={pending} onClick={() => startTransition(async () => { await respondToBooking(bookingId, "approved"); })}>
        Accept terms
      </Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => startTransition(async () => { await respondToBooking(bookingId, "declined"); })}>
        Decline
      </Button>
    </div>
  );
}
