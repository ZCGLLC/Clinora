"use client";

import { useState } from "react";
import { resetDemoAction } from "@/lib/auth/actions";
import { clearDrafts } from "@/components/layout/draft-cache-clear";

export function DemoControls({ role, signedIn }: { role?: "practitioner" | "clinic"; signedIn?: boolean }) {
  const [confirm, setConfirm] = useState(false);
  const other = role === "clinic" ? "practitioner" : "clinic";
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      {role ? (
        <>
          <a className="underline decoration-white/40 underline-offset-2 hover:decoration-white" href={`/demo/enter?role=${other}&switch=1`} onClick={clearDrafts}>
            Switch Demo Role
          </a>
          <a className="underline decoration-white/40 underline-offset-2 hover:decoration-white" href="/demo/exit" onClick={clearDrafts}>
            Exit demo
          </a>
        </>
      ) : null}
      {signedIn ? (
        confirm ? (
          <span className="flex flex-wrap items-center gap-2">
            <span>Reset all demonstration changes?</span>
            <form action={resetDemoAction} onSubmit={clearDrafts}>
              <button type="submit" className="underline">Confirm reset</button>
            </form>
            <button type="button" className="underline" onClick={() => setConfirm(false)}>Cancel</button>
          </span>
        ) : (
          <button type="button" className="underline decoration-white/40 underline-offset-2 hover:decoration-white" onClick={() => setConfirm(true)}>
            Reset demo
          </button>
        )
      ) : null}
    </div>
  );
}
