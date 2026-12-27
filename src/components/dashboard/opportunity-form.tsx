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
  const [deadline, setDeadline] = useState("");
  const [specialty, setSpecialty] = useState("Dentistry");
  const [procedure, setProcedure] = useState("Root canal treatment");
  const [experience, setExperience] = useState("4");
  const [credential, setCredential] = useState("Valid PM&DC dental registration");
  const [notes, setNotes] = useState("Demonstration assignment. No patient information is included.");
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
            specialty: specialty as "Dentistry" | "Dermatology" | "Aesthetic Medicine",
            procedureCategory: procedure,
            experienceYearsRequired: Number(experience) || 0,
            applicationDeadline: deadline ? new Date(`${deadline}T18:00:00+05:00`).toISOString() : undefined,
            startAt: new Date(`${date}T${start}:00+05:00`).toISOString(),
            endAt: new Date(`${date}T${end}:00+05:00`).toISOString(),
            compensation: Number(compensation),
            description: notes,
            specialistQualification: "MDS Endodontics or equivalent specialist training preferred",
            registrationRequirement: credential,
            requiredProcedure: procedure,
          }).catch(() => ({ success: false, error: "We could not confirm whether the opportunity was posted. Reload the page to check." }));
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
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label>Specialty</Label>
          <Select className="mt-1.5" value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
            <option>Dentistry</option>
            <option>Dermatology</option>
            <option>Aesthetic Medicine</option>
          </Select>
        </div>
        <div>
          <Label>Procedure</Label>
          <Input className="mt-1.5" value={procedure} onChange={(e) => setProcedure(e.target.value)} />
        </div>
        <div>
          <Label>Experience (years)</Label>
          <Input className="mt-1.5" type="number" min="0" value={experience} onChange={(e) => setExperience(e.target.value)} />
        </div>
      </div>
      <div>
        <Label>Application deadline</Label>
        <Input className="mt-1.5" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
      </div>
      <div>
        <Label>Compensation (PKR)</Label>
        <Input className="mt-1.5" value={compensation} onChange={(e) => setCompensation(e.target.value)} />
      </div>
      <div>
        <Label>Notes</Label>
        <Textarea className="mt-1.5" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <div>
        <Label>Required credential</Label>
        <Input className="mt-1.5" value={credential} onChange={(e) => setCredential(e.target.value)} />
      </div>
      <Button type="submit" disabled={pending || !clinicId}>{pending ? "Posting…" : "Post opportunity"}</Button>
      {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
    </form>
  );
}
