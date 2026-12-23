"use client";

import { cloneElement, useState, useTransition, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import {
  addCredentialDocument,
  savePractitionerOnboarding,
} from "@/lib/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { MultiSelect, splitSelected } from "@/components/ui/multi-select";
import { CITY_AREAS, PAKISTAN_CITIES } from "@/lib/demo/constants";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const steps = [
  "Personal",
  "Qualifications",
  "Procedures",
  "Employment",
  "Credentials",
  "Availability",
  "Review",
];

const procedureOptions = [
  "General dentistry",
  "Root canal treatment",
  "Dental implants",
  "Orthodontics",
  "Veneers",
  "Smile makeovers",
  "Extractions",
  "Cosmetic dentistry",
  "Pediatric dentistry",
  "Oral surgery",
  "General dermatology",
  "Acne treatment",
  "Laser procedures",
  "Chemical peels",
  "Hair treatments",
  "Cosmetic dermatology",
];

export function PractitionerWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({
    legalName: "",
    displayName: "",
    phone: "",
    city: "Karachi",
    preferredLocations: "DHA, Clifton",
    profession: "Dentist",
    primarySpecialty: "Dentistry",
    subspecialties: "",
    pmdcNumber: "",
    registrationExpiry: "",
    education: "",
    institution: "",
    graduationYear: "",
    yearsExperience: "5",
    selectedProcedures: ["General dentistry"] as string[],
    employer: "",
    position: "",
    responsibilities: "",
    credentialFile: "",
    travelRadiusKm: "20",
    hourlyRateExpectation: "5000",
    willingToRentSpace: true,
    willingToAcceptVisiting: true,
    publicConsent: true,
    bio: "",
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function save(submit = false) {
    startTransition(async () => {
      const result = await savePractitionerOnboarding({
        legalName: form.legalName,
        displayName: form.displayName || form.legalName,
        phone: form.phone,
        city: form.city,
        preferredLocations: form.preferredLocations.split(",").map((s) => s.trim()).filter(Boolean),
        profession: form.profession,
        primarySpecialty: form.primarySpecialty as "Dentistry" | "Dermatology" | "Aesthetic Medicine",
        subspecialties: form.subspecialties.split(",").map((s) => s.trim()).filter(Boolean),
        pmdcNumber: form.pmdcNumber,
        registrationExpiry: form.registrationExpiry,
        education: form.education,
        institution: form.institution,
        graduationYear: form.graduationYear ? Number(form.graduationYear) : undefined,
        yearsExperience: Number(form.yearsExperience) || 0,
        bio: form.bio || "Independent healthcare professional on Clinova.",
        procedures: form.selectedProcedures.map((name) => ({
          name,
          specialty: form.primarySpecialty as "Dentistry" | "Dermatology" | "Aesthetic Medicine",
          yearsExperience: Number(form.yearsExperience) || 0,
        })),
        employmentHistory: form.employer
          ? [
              {
                organization: form.employer,
                position: form.position,
                startDate: "2020-01-01",
                responsibilities: form.responsibilities,
                proceduresPerformed: form.selectedProcedures.slice(0, 3),
              },
            ]
          : [],
        travelRadiusKm: Number(form.travelRadiusKm) || 15,
        hourlyRateExpectation: Number(form.hourlyRateExpectation) || undefined,
        willingToRentSpace: form.willingToRentSpace,
        willingToAcceptVisiting: form.willingToAcceptVisiting,
        publicConsent: form.publicConsent,
        submit,
      });

      if (form.credentialFile) {
        await addCredentialDocument({
          entityType: "practitioner",
          type: "registration",
          fileName: form.credentialFile,
        });
      }

      if (!result.success) {
        setMessage(result.error || "Could not save");
        return;
      }
      setMessage(result.message || (submit ? "Submitted for review." : "Progress saved."));
      if (submit) router.push("/dashboard/practitioner/verification");
    });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <div className="flex items-center justify-between gap-2">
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
      </div>

      <div className="rounded-3xl border border-[#E5EAE9] bg-white p-6 md:p-8">
        {step === 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Full legal name"><Input value={form.legalName} onChange={(e) => update("legalName", e.target.value)} /></Field>
            <Field label="Professional display name"><Input value={form.displayName} onChange={(e) => update("displayName", e.target.value)} /></Field>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => update("phone", e.target.value)} /></Field>
            <Field label="City">
              <Select value={form.city} onChange={(e) => update("city", e.target.value)}>
                {PAKISTAN_CITIES.map((city) => <option key={city}>{city}</option>)}
              </Select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Preferred working locations">
                <MultiSelect
                  value={splitSelected(form.preferredLocations)}
                  onChange={(next) => update("preferredLocations", next.join(", "))}
                  options={CITY_AREAS[form.city as keyof typeof CITY_AREAS] || CITY_AREAS.Karachi}
                  placeholder="Select neighbourhoods"
                />
              </Field>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Profession"><Input value={form.profession} onChange={(e) => update("profession", e.target.value)} /></Field>
            <Field label="Primary specialty">
              <Select value={form.primarySpecialty} onChange={(e) => update("primarySpecialty", e.target.value)}>
                <option>Dentistry</option>
                <option>Dermatology</option>
                <option>Aesthetic Medicine</option>
              </Select>
            </Field>
            <Field label="PM&DC registration number"><Input value={form.pmdcNumber} onChange={(e) => update("pmdcNumber", e.target.value)} /></Field>
            <Field label="Registration expiry"><Input type="date" value={form.registrationExpiry} onChange={(e) => update("registrationExpiry", e.target.value)} /></Field>
            <Field label="Education"><Input value={form.education} onChange={(e) => update("education", e.target.value)} /></Field>
            <Field label="Institution"><Input value={form.institution} onChange={(e) => update("institution", e.target.value)} /></Field>
            <Field label="Graduation year"><Input value={form.graduationYear} onChange={(e) => update("graduationYear", e.target.value)} /></Field>
            <Field label="Years of experience"><Input value={form.yearsExperience} onChange={(e) => update("yearsExperience", e.target.value)} /></Field>
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="text-sm text-[#64748B]">Select procedures. Experience starts as self-reported until verified.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {procedureOptions.map((proc) => {
                const checked = form.selectedProcedures.includes(proc);
                return (
                  <label key={proc} className="flex items-center gap-2 rounded-xl border border-[#E5EAE9] px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        update(
                          "selectedProcedures",
                          checked
                            ? form.selectedProcedures.filter((p) => p !== proc)
                            : [...form.selectedProcedures, proc],
                        )
                      }
                    />
                    {proc}
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4">
            <Field label="Clinic or hospital name"><Input value={form.employer} onChange={(e) => update("employer", e.target.value)} /></Field>
            <Field label="Position"><Input value={form.position} onChange={(e) => update("position", e.target.value)} /></Field>
            <Field label="Responsibilities"><Textarea value={form.responsibilities} onChange={(e) => update("responsibilities", e.target.value)} /></Field>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <p className="text-sm text-[#64748B]">
              Use a fictional example file name. Demonstration mode records a private placeholder and does not store real identity documents, passwords or patient information.
            </p>
            <Field label="Example credential file">
              <Input
                value={form.credentialFile}
                onChange={(e) => update("credentialFile", e.target.value)}
                placeholder="example-registration.pdf"
              />
            </Field>
            <Button type="button" variant="outline" onClick={() => update("credentialFile", "example-registration.pdf")}>
              Use example file
            </Button>
            <label className="flex items-start gap-2 text-sm text-[#64748B]">
              <input
                type="checkbox"
                className="mt-1"
                checked={form.publicConsent}
                onChange={(e) => update("publicConsent", e.target.checked)}
              />
              I consent to credential checks and, once verified, to displaying my approved professional profile publicly.
            </label>
          </div>
        )}

        {step === 5 && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Travel radius (km)"><Input value={form.travelRadiusKm} onChange={(e) => update("travelRadiusKm", e.target.value)} /></Field>
            <Field label="Hourly compensation expectation (PKR)"><Input value={form.hourlyRateExpectation} onChange={(e) => update("hourlyRateExpectation", e.target.value)} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.willingToRentSpace} onChange={(e) => update("willingToRentSpace", e.target.checked)} /> Willing to rent clinical space</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.willingToAcceptVisiting} onChange={(e) => update("willingToAcceptVisiting", e.target.checked)} /> Willing to accept visiting assignments</label>
            <div className="md:col-span-2"><Field label="Professional biography"><Textarea value={form.bio} onChange={(e) => update("bio", e.target.value)} /></Field></div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-3 text-sm text-[#64748B]">
            <p><span className="font-medium text-[#102A36]">Name:</span> {form.displayName || form.legalName}</p>
            <p><span className="font-medium text-[#102A36]">Specialty:</span> {form.primarySpecialty}</p>
            <p><span className="font-medium text-[#102A36]">PM&DC:</span> {form.pmdcNumber || "Not provided"}</p>
            <p><span className="font-medium text-[#102A36]">Procedures:</span> {form.selectedProcedures.join(", ")}</p>
            <p>Submitting a new profile moves it to Pending Review. An already verified demonstration profile stays published and unchanged.</p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" disabled={step === 0 || pending} onClick={() => setStep((s) => s - 1)}>
            Back
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" disabled={pending} onClick={() => save(false)}>
              Save & resume later
            </Button>
            {step < steps.length - 1 ? (
              <Button
                type="button"
                disabled={pending}
                onClick={() => {
                  const error = validateStep(step, form);
                  if (error) {
                    setMessage(error);
                    return;
                  }
                  setMessage(null);
                  setStep((s) => s + 1);
                }}
              >
                Continue
              </Button>
            ) : (
              <Button
                type="button"
                disabled={pending}
                onClick={() => {
                  const error = validateStep(0, form) || validateStep(1, form) || validateStep(2, form);
                  if (error) {
                    setMessage(error);
                    return;
                  }
                  save(true);
                }}
              >
                Submit for review
              </Button>
            )}
          </div>
        </div>
        {message ? (
          <p className={`mt-4 text-sm ${message.startsWith("Progress") || message.startsWith("Submitted") || message.startsWith("This demonstration") ? "text-[#087F78]" : "text-[#B45309]"}`}>
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactElement<{ id?: string }> }) {
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <div>
      <Label htmlFor={id} className="mb-1.5 block">{label}</Label>
      {cloneElement(children, { id })}
    </div>
  );
}

function validateStep(
  step: number,
  form: {
    legalName: string;
    phone: string;
    city: string;
    profession: string;
    pmdcNumber: string;
    education: string;
    yearsExperience: string;
    selectedProcedures: string[];
  },
): string | null {
  if (step === 0) {
    if (!form.legalName.trim()) return "Enter your full legal name.";
    if (!form.phone.trim()) return "Enter a phone number.";
    if (!form.city.trim()) return "Enter your city.";
  }
  if (step === 1) {
    if (!form.profession.trim()) return "Enter your profession.";
    if (!form.pmdcNumber.trim()) return "Enter a demonstration registration number.";
    if (!form.education.trim()) return "Enter your education.";
    const years = Number(form.yearsExperience);
    if (!Number.isFinite(years) || years < 0) return "Enter years of experience as a number.";
  }
  if (step === 2 && form.selectedProcedures.length === 0) {
    return "Select at least one procedure.";
  }
  return null;
}
