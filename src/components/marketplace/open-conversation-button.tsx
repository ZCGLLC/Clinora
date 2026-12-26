"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { openConversation } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";

export function OpenConversationButton({
  otherUserId,
  subject,
  contextType,
  contextId,
  messagesPath,
}: {
  otherUserId: string;
  subject: string;
  contextType: "inquiry" | "opportunity" | "application" | "booking" | "invitation";
  contextId: string;
  messagesPath: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <div>
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          void openConversation({ otherUserId, subject, contextType, contextId }).then((result) => {
            if (!result.success || !result.id) {
              setError(result.error || "Sign in to open a demonstration conversation.");
              return;
            }
            router.push(`${messagesPath}?conversation=${result.id}`);
          });
        }}
      >
        Open messages
      </Button>
      {error ? <p className="mt-2 text-sm text-[#B45309]">{error}</p> : null}
    </div>
  );
}
