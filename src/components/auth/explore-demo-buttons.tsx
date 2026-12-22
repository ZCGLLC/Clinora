"use client";

import { useTransition } from "react";
import { exploreDemoAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export function ExploreDemoButtons() {
  const [pending, startTransition] = useTransition();

  return (
    <div className="rounded-xl bg-[#F3F6F5] p-4 text-left">
      <p className="font-medium text-[#102A36]">Explore demo</p>
      <p className="mt-1 text-xs leading-relaxed">
        Open a fictional dashboard preview. No registration or personal documents are required.
      </p>
      <div className="mt-3 grid gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => startTransition(async () => { await exploreDemoAction("practitioner"); })}
        >
          Explore as a Practitioner
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => startTransition(async () => { await exploreDemoAction("clinic"); })}
        >
          Explore as a Clinic Owner
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          onClick={() => startTransition(async () => { await exploreDemoAction("admin"); })}
        >
          Open administrative preview
        </Button>
      </div>
    </div>
  );
}
