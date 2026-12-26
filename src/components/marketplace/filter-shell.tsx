"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function FilterShell({ children, resultCount }: { children: ReactNode; resultCount: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-3 lg:hidden">
        <Button type="button" variant="outline" onClick={() => setOpen(true)}>
          Filters
        </Button>
        <p className="text-sm text-[#64748B]">{resultCount} {resultCount === 1 ? "result" : "results"}</p>
      </div>
      <div className={`${open ? "fixed inset-0 z-50 overflow-y-auto bg-[#102A36]/40 p-4" : "hidden"} lg:static lg:block lg:bg-transparent lg:p-0`}>
        <div className={`${open ? "rounded-3xl bg-[#FAFBFA] p-4" : ""}`}>
          <div className="mb-3 flex items-center justify-between lg:hidden">
            <p className="font-medium text-[#102A36]">Filters</p>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Close</Button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
