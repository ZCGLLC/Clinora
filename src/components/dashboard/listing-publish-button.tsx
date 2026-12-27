"use client";

import { useState } from "react";
import { setClinicPublished } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

export function ListingPublishButton({ clinicId, published }: { clinicId: string; published: boolean }) {
  const [message, setMessage] = useState("");
  return (
    <div className="mt-3">
      <Button
        type="button"
        variant="outline"
        onClick={async () => {
          const result = await setClinicPublished(clinicId, !published);
          setMessage(result.success ? (published ? "Listing paused." : "Listing published.") : result.error || "The listing could not be updated.");
        }}
      >
        {published ? "Pause listing" : "Publish listing"}
      </Button>
      {message ? <p className="mt-2 text-sm text-[#64748B]">{message}</p> : null}
    </div>
  );
}
