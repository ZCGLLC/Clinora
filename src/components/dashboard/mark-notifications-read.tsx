"use client";

import { useEffect, useState } from "react";
import { markNotificationsRead } from "@/lib/actions/marketplace";

export function MarkNotificationsRead({ manual = false }: { manual?: boolean }) {
  const [error, setError] = useState("");
  useEffect(() => {
    if (!manual) void markNotificationsRead().catch(() => undefined);
  }, [manual]);
  if (!manual) return null;
  return (
    <div className="mt-2 text-sm">
      <button
        type="button"
        className="text-[#087F78] hover:underline"
        onClick={() => markNotificationsRead().catch(() => setError("Notifications could not be updated. Try again."))}
      >
        Mark all as read
      </button>
      {error ? <p role="alert" className="text-[#B42318]">{error}</p> : null}
    </div>
  );
}
