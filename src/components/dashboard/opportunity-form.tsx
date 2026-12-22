"use client";

import { useState, useTransition } from "react";
import { createOpportunity } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function OpportunityForm({ clinics }: { clinics: Array<{ id: string; name: string }> }) {
  const [clinicId, setClinicId] = useState(clinics[0]?.id || "");
  const [title, setTitle] = useState("Visiting Endodontist Required");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState("12:00");
  const [compensation, setCompensation] = useState("15000");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-4 rounded-2xl border border-[#E5EAE9] bg-white p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!date) {
          setMessage("Select a date.");
          return;
        }
        startTransition(async () => {
          const result = await createOpportunity({
            clinicId,
            title,
            specialty: "Dentistry",
            procedureCategory: "Root canal treatment",
            experienceYearsRequired: 4,
            startAt: new Date(`${date}T${start}:00+05:00`).toISOString(),
            endAt: new Date(`${date}T${end}:00+05:00`).toISOString(),
            compensation: Number(compensation),
            description: "Demonstration root canal assignment. No patient information is included.",
            specialistQualification: "MDS Endodontics or equivalent specialist training preferred",
          });
          setMessage(result.success ? "Opportunity posted." : result.error || "Could not post opportunity.");
        });
      }}
    >
      <div>
        <Label>Clinic</Label>
        <Select className="mt-1.5" value={clinicId} onChange={(e) => setClinicId(e.target.value)}>
          {clinics.map((clinic) => (
            <option key={clinic.id} value={clinic.id}>{clinic.name}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label>Title</Label>
        <Input className="mt-1.5" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label>Date</Label>
          <Input className="mt-1.5" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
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
        <Label>Compensation (PKR)</Label>
        <Input className="mt-1.5" value={compensation} onChange={(e) => setCompensation(e.target.value)} />
      </div>
      <div>
        <Label>Notes</Label>
        <Textarea className="mt-1.5" defaultValue="Specialist qualification is listed separately from general dental registration." />
      </div>
      <Button type="submit" disabled={pending || !clinicId}>{pending ? "Posting…" : "Post opportunity"}</Button>
      {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
    </form>
  );
}
