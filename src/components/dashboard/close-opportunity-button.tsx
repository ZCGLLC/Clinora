"use client";

import { useState } from "react";
import { closeOpportunity } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

export function CloseOpportunityButton({ opportunityId, status }: { opportunityId: string; status: string }) {
  const [message, setMessage] = useState("");
  if (status !== "open" && status !== "draft") return null;
  return (
    <div className="mt-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={async () => {
          const result = await closeOpportunity(opportunityId);
          setMessage(result.success ? "Opening closed. Existing applications stay in history." : result.error || "The opening could not be closed.");
        }}
      >
        Close opening
      </Button>
      {message ? <p className="mt-1 text-sm text-[#64748B]">{message}</p> : null}
    </div>
  );
}
