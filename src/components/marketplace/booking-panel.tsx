"use client";

import { useState, useTransition } from "react";
import { createBookingRequest } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatPKR } from "@/lib/utils";
import type { ClinicResource } from "@/types";

export function BookingPanel({
  clinicId,
  resources,
}: {
  clinicId: string;
  resources: ClinicResource[];
}) {
  const [resourceId, setResourceId] = useState(resources[0]?.id || "");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState("14:00");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const resource = resources.find((r) => r.id === resourceId);

  function submit() {
    if (!date || !resourceId) {
      setMessage("Select a resource and date.");
      return;
    }
    const startAt = new Date(`${date}T${start}:00`);
    const endAt = new Date(`${date}T${end}:00`);
    startTransition(async () => {
      const result = await createBookingRequest({
        clinicId,
        resourceId,
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        notes,
      });
      setMessage(result.success ? "Booking request submitted." : result.error || "Request failed.");
    });
  }

  return (
    <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5 shadow-[0_12px_40px_rgba(16,42,54,0.08)]">
      <p className="text-sm text-[#64748B]">From</p>
      <p className="text-2xl font-semibold text-[#102A36]">
        {formatPKR(resource?.hourlyPrice || 0)}
        <span className="text-sm font-normal text-[#64748B]"> / hour</span>
      </p>
      <div className="mt-4 space-y-3">
        <div>
          <Label>Resource</Label>
          <Select className="mt-1.5" value={resourceId} onChange={(e) => setResourceId(e.target.value)}>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Date</Label>
          <Input className="mt-1.5" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>Start</Label>
            <Input className="mt-1.5" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div>
            <Label>End</Label>
            <Input className="mt-1.5" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
        </div>
        <div>
          <Label>Notes</Label>
          <Textarea className="mt-1.5" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Procedure type, equipment needs…" />
        </div>
        <Button className="w-full" onClick={submit} disabled={pending || resources.length === 0}>
          {pending ? "Submitting…" : "Request Booking"}
        </Button>
        {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
        <p className="text-xs text-[#64748B]">
          Requests require a verified practitioner account. Approved bookings cannot overlap on the same resource.
        </p>
      </div>
    </div>
  );
}
