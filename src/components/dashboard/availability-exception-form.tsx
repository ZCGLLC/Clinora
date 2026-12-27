"use client";

import { useState } from "react";
import { saveClinicClosure, saveResourceBlock } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

export function AvailabilityExceptionForm({
  clinicId,
  resources,
  closures,
}: {
  clinicId: string;
  resources: Array<{ id: string; name: string; blockedDates?: string[] }>;
  closures: string[];
}) {
  const [message, setMessage] = useState("");
  return (
    <div className="mt-4 space-y-3 text-sm">
      <p className="text-[#64748B]">Exceptional closures override weekly hours. A funded booking stays protected.</p>
      {closures.length ? <p>Closed dates: {closures.join(", ")}</p> : <p className="text-[#64748B]">No exceptional closures.</p>}
      <form
        className="flex flex-wrap items-end gap-2"
        action={async (formData) => {
          const result = await saveClinicClosure(clinicId, String(formData.get("date") || ""), true);
          setMessage(result.success ? "Closure saved." : result.error || "Closure could not be saved.");
        }}
      >
        <label>
          Close clinic on
          <input name="date" type="date" required className="mt-1 block rounded-lg border border-[#E5EAE9] px-3 py-2" />
        </label>
        <Button type="submit" size="sm">Save closure</Button>
      </form>
      {resources.map((resource) => (
        <form
          key={resource.id}
          className="flex flex-wrap items-end gap-2"
          action={async (formData) => {
            const result = await saveResourceBlock(resource.id, String(formData.get("date") || ""), true);
            setMessage(result.success ? `${resource.name} blocked.` : result.error || "The resource could not be blocked.");
          }}
        >
          <label>
            Block {resource.name}
            <input name="date" type="date" required className="mt-1 block rounded-lg border border-[#E5EAE9] px-3 py-2" />
          </label>
          <Button type="submit" size="sm" variant="outline">Block date</Button>
          {resource.blockedDates?.length ? <span className="text-[#64748B]">{resource.blockedDates.join(", ")}</span> : null}
        </form>
      ))}
      {message ? <p className="text-[#64748B]">{message}</p> : null}
    </div>
  );
}
