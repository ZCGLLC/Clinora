"use client";

import { useState } from "react";

export function DemoControls({ role }: { role?: "practitioner" | "clinic" }) {
  const [confirm, setConfirm] = useState(false);
  const other = role === "clinic" ? "practitioner" : "clinic";
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      {role ? (
        <a className="underline decoration-white/40 underline-offset-2 hover:decoration-white" href={`/demo/enter?role=${other}`}>
          Switch Demo Role
        </a>
      ) : null}
      {confirm ? (
        <span className="flex flex-wrap items-center gap-2">
          <span>Reset all demonstration changes?</span>
          <a className="underline" href="/demo/reset?confirm=1">Confirm reset</a>
          <button type="button" className="underline" onClick={() => setConfirm(false)}>Cancel</button>
        </span>
      ) : (
        <button type="button" className="underline decoration-white/40 underline-offset-2 hover:decoration-white" onClick={() => setConfirm(true)}>
          Reset demo
        </button>
      )}
    </div>
  );
}
