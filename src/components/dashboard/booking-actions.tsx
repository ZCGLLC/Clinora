"use client";

import { useState, useTransition } from "react";
import { respondToBooking } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

export function BookingActions({ bookingId }: { bookingId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  function respond(decision: "approved" | "declined") {
    setError("");
    startTransition(async () => {
      try {
        const result = await respondToBooking(bookingId, decision);
        if (!result.success) setError(result.error || "The booking could not be updated.");
      } catch {
        setError("We could not confirm this change. Reload the page to check the booking.");
      }
    });
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Button size="sm" disabled={pending} onClick={() => respond("approved")}>
        Accept terms
      </Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => respond("declined")}>
        Decline
      </Button>
      {error ? <p role="alert" className="w-full text-sm text-[#B42318]">{error}</p> : null}
    </div>
  );
}
