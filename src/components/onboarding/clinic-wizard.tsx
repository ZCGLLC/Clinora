"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveClinicOnboarding } from "@/lib/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { MultiSelect, splitSelected } from "@/components/ui/multi-select";
import { PAKISTAN_CITIES } from "@/lib/demo/constants";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const steps = [
  "Owner",
  "Clinic",
  "Verification",
  "Facilities",
  "Photos",
  "Pricing",
  "Review",
];

export function ClinicWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({
    ownerName: "",
    ownerPosition: "Owner",
    clinicName: "",
    description: "",
    clinicType: "Dental clinic",
    specialty: "Dentistry",
    address: "",
    city: "Karachi",
    area: "",
    contactPhone: "",
    contactEmail: "",
    amenities: "Air conditioning, Parking, Internet access",
    resourceName: "Dental Chair Suite A",
    resourceType: "Dental chair",
    hourlyPrice: "4000",
    halfDayPrice: "16000",
    fullDayPrice: "28000",
    photoUrl: "/images/dental1.jpg",
    cancellationPolicy:
      "Cancel at least 24 hours before the booking start time.",
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function save(submit = false) {
    startTransition(async () => {
      const result = await saveClinicOnboarding({
        ownerName: form.ownerName,
        ownerPosition: form.ownerPosition,
        clinicName: form.clinicName,
        description: form.description,
        clinicType: form.clinicType,
        specialties: (splitSelected(form.specialty).length ? splitSelected(form.specialty) : ["Dentistry"]) as Array<"Dentistry" | "Dermatology" | "Aesthetic Medicine">,
        address: form.address,
        city: form.city,
        area: form.area,
        contactPhone: form.contactPhone,
        contactEmail: form.contactEmail,
        amenities: form.amenities.split(",").map((s) => s.trim()).filter(Boolean),
        resourceName: form.resourceName,
        resourceType: form.resourceType,
        hourlyPrice: Number(form.hourlyPrice),
        halfDayPrice: Number(form.halfDayPrice),
        fullDayPrice: Number(form.fullDayPrice),
        photoUrl: form.photoUrl,
        cancellationPolicy: form.cancellationPolicy,
        submit,
      });
      if (!result.success) {
        setMessage(result.error || "Could not save");
        return;
      }
      setMessage(submit ? "Clinic submitted for review." : "Progress saved.");
      if (submit) router.push("/dashboard/clinic/verification");
    });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex items-center justify-between gap-2">
        {steps.map((label, index) => (
          <div key={label} className="flex flex-1 flex-col items-center gap-2">
            <div
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold",
                index <= step ? "bg-[#087F78] text-white" : "bg-[#E5EAE9] text-[#64748B]",
              )}
            >
              {index + 1}
            </div>
            <span className="hidden text-[11px] text-[#64748B] sm:block">{label}</span>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-[#E5EAE9] bg-white p-6 md:p-8">
        {step === 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Full name"><Input value={form.ownerName} onChange={(e) => update("ownerName", e.target.value)} /></Field>
            <Field label="Position / authority"><Input value={form.ownerPosition} onChange={(e) => update("ownerPosition", e.target.value)} /></Field>
            <Field label="Contact phone"><Input value={form.contactPhone} onChange={(e) => update("contactPhone", e.target.value)} /></Field>
            <Field label="Contact email"><Input value={form.contactEmail} onChange={(e) => update("contactEmail", e.target.value)} /></Field>
          </div>
        )}
        {step === 1 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Clinic name"><Input value={form.clinicName} onChange={(e) => update("clinicName", e.target.value)} /></Field>
            <Field label="Clinic type"><Input value={form.clinicType} onChange={(e) => update("clinicType", e.target.value)} /></Field>
            <Field label="Specialty">
              <MultiSelect
                value={splitSelected(form.specialty)}
                onChange={(next) => update("specialty", next.join(","))}
                options={["Dentistry", "Dermatology", "Aesthetic Medicine"]}
                placeholder="Select specialties"
              />
            </Field>
            <Field label="Area"><Input value={form.area} onChange={(e) => update("area", e.target.value)} placeholder="DHA, Clifton…" /></Field>
            <Field label="City">
              <Select value={form.city} onChange={(e) => update("city", e.target.value)}>
                {PAKISTAN_CITIES.map((city) => <option key={city}>{city}</option>)}
              </Select>
            </Field>
            <Field label="Address"><Input value={form.address} onChange={(e) => update("address", e.target.value)} /></Field>
            <div className="md:col-span-2"><Field label="Description"><Textarea value={form.description} onChange={(e) => update("description", e.target.value)} /></Field></div>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3 text-sm text-[#64748B]">
            <p>Clinic verification requires business and healthcare establishment documentation where applicable, licence details, and proof of authority to list the premises.</p>
            <p>On this preview, submission places the clinic in Pending Review. Use fictional example details only. Real licence files are not collected.</p>
            <p>Administrative approval is required before publishing real listings.</p>
          </div>
        )}
        {step === 3 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Primary resource name"><Input value={form.resourceName} onChange={(e) => update("resourceName", e.target.value)} /></Field>
            <Field label="Resource type"><Input value={form.resourceType} onChange={(e) => update("resourceType", e.target.value)} /></Field>
            <div className="md:col-span-2"><Field label="Amenities"><Input value={form.amenities} onChange={(e) => update("amenities", e.target.value)} /></Field></div>
          </div>
        )}
        {step === 4 && (
          <Field label="Cover photograph URL (licensed stock or your hosted image)">
            <Input value={form.photoUrl} onChange={(e) => update("photoUrl", e.target.value)} />
          </Field>
        )}
        {step === 5 && (
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Hourly (PKR)"><Input value={form.hourlyPrice} onChange={(e) => update("hourlyPrice", e.target.value)} /></Field>
            <Field label="Half-day (PKR)"><Input value={form.halfDayPrice} onChange={(e) => update("halfDayPrice", e.target.value)} /></Field>
            <Field label="Full-day (PKR)"><Input value={form.fullDayPrice} onChange={(e) => update("fullDayPrice", e.target.value)} /></Field>
            <div className="md:col-span-3"><Field label="Cancellation policy"><Textarea value={form.cancellationPolicy} onChange={(e) => update("cancellationPolicy", e.target.value)} /></Field></div>
          </div>
        )}
        {step === 6 && (
          <div className="space-y-2 text-sm text-[#64748B]">
            <p><span className="font-medium text-[#102A36]">Clinic:</span> {form.clinicName}</p>
            <p><span className="font-medium text-[#102A36]">Location:</span> {form.area}, {form.city}</p>
            <p><span className="font-medium text-[#102A36]">Resource:</span> {form.resourceName} from PKR {form.hourlyPrice}/hr</p>
            <p>Submit for administrative review before publishing.</p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" disabled={step === 0 || pending} onClick={() => setStep((s) => s - 1)}>Back</Button>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" disabled={pending} onClick={() => save(false)}>Save & resume later</Button>
            {step < steps.length - 1 ? (
              <Button type="button" disabled={pending} onClick={() => setStep((s) => s + 1)}>Continue</Button>
            ) : (
              <Button type="button" disabled={pending} onClick={() => save(true)}>Submit for review</Button>
            )}
          </div>
        </div>
        {message ? <p className="mt-4 text-sm text-[#087F78]">{message}</p> : null}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="mb-1.5 block">{label}</Label>
      {children}
    </div>
  );
}
