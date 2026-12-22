"use client";

import { useState, useTransition } from "react";
import { createClinicResource } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const equipmentByType: Record<string, { equipment: string[]; staff: string[] }> = {
  "Dental chair": { equipment: ["Dental chair", "Sterilization equipment"], staff: ["Dental assistant"] },
  "Treatment room": { equipment: ["Treatment bed", "Procedure lamp"], staff: ["Clinic nurse"] },
  "Consultation room": { equipment: ["Consultation room", "Examination light"], staff: [] },
};

export function ResourceForm({ clinics }: { clinics: Array<{ id: string; name: string }> }) {
  const [clinicId, setClinicId] = useState(clinics[0]?.id || "");
  const [name, setName] = useState("Treatment Room C");
  const [resourceType, setResourceType] = useState("Treatment room");
  const [description, setDescription] = useState("Demonstration clinical resource.");
  const [hourlyPrice, setHourlyPrice] = useState("3200");
  const [availableHours, setAvailableHours] = useState("Monday to Saturday, within clinic operating hours.");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-4 rounded-2xl border border-[#E5EAE9] bg-white p-5"
      onSubmit={(event) => {
        event.preventDefault();
        const hourly = Number(hourlyPrice);
        if (!name.trim()) {
          setMessage("Enter a resource name.");
          return;
        }
        if (!Number.isFinite(hourly) || hourly <= 0) {
          setMessage("Enter an hourly price greater than zero.");
          return;
        }
        const defaults = equipmentByType[resourceType] || equipmentByType["Treatment room"];
        startTransition(async () => {
          const result = await createClinicResource({
            clinicId,
            name,
            resourceType,
            description,
            hourlyPrice: hourly,
            halfDayPrice: hourly * 4,
            fullDayPrice: hourly * 7,
            equipment: defaults.equipment,
            supportingStaff: defaults.staff,
            availableHours,
          });
          setMessage(result.success ? "Resource added to the demonstration listing." : result.error || "Could not add resource.");
        });
      }}
    >
      <div>
        <Label htmlFor="resource-clinic">Clinic</Label>
        <Select id="resource-clinic" className="mt-1.5" value={clinicId} onChange={(e) => setClinicId(e.target.value)}>
          {clinics.map((clinic) => (
            <option key={clinic.id} value={clinic.id}>{clinic.name}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="resource-name">Resource name</Label>
        <Input id="resource-name" className="mt-1.5" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="resource-type">Resource type</Label>
        <Select id="resource-type" className="mt-1.5" value={resourceType} onChange={(e) => setResourceType(e.target.value)}>
          <option>Dental chair</option>
          <option>Treatment room</option>
          <option>Consultation room</option>
        </Select>
      </div>
      <div>
        <Label htmlFor="resource-price">Hourly price (PKR)</Label>
        <Input id="resource-price" className="mt-1.5" inputMode="decimal" value={hourlyPrice} onChange={(e) => setHourlyPrice(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="resource-hours">Available hours</Label>
        <Input id="resource-hours" className="mt-1.5" value={availableHours} onChange={(e) => setAvailableHours(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="resource-description">Description</Label>
        <Textarea id="resource-description" className="mt-1.5" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <Button type="submit" disabled={pending || !clinicId}>{pending ? "Saving…" : "Add resource"}</Button>
      {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
    </form>
  );
}
