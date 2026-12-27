"use client";

import Link from "@/components/ui/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { calculateClinic, defaultClinicInput } from "@/lib/finance/clinic";
import { formatMoney } from "@/lib/finance/numbers";
import { calculatePractitioner, defaultPractitionerInput } from "@/lib/finance/practitioner";
import { readSession, writeSession } from "@/lib/finance/storage";

export function HomepageEarnings() {
  const [role, setRole] = useState<"clinic" | "practitioner">("clinic");
  const [occupancy, setOccupancy] = useState(50);
  const [patients, setPatients] = useState(5);

  const clinic = useMemo(() => calculateClinic({ ...defaultClinicInput(), occupancyPercent: occupancy }), [occupancy]);
  const practice = useMemo(
    () => calculatePractitioner({ ...defaultPractitionerInput(), patientsPerDay: patients }),
    [patients],
  );

  function openCalculator() {
    const stored = readSession({
      role,
      clinic: defaultClinicInput(),
      practitioner: defaultPractitionerInput(),
    });
    writeSession({
      ...stored,
      role,
      clinic: { ...defaultClinicInput(), ...stored.clinic, occupancyPercent: occupancy },
      practitioner: { ...defaultPractitionerInput(), ...stored.practitioner, patientsPerDay: patients },
    });
  }

  const monthly = role === "clinic" ? clinic?.grossMonthlyRevenue : practice?.netMonthlyEarnings;
  const annual = role === "clinic" ? clinic?.annualGrossRevenue : practice?.annualEarnings;

  return (
    <section className="container-page py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Earnings calculator</p>
        <h2 className="section-heading mt-3">Discover Your Earning Potential.</h2>
        <p className="prose-muted mt-4">
          Whether you own a clinic or are building your independent practice, discover what Clinova could make possible.
        </p>
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setRole("clinic")}
          aria-pressed={role === "clinic"}
          className={`rounded-3xl border p-6 text-left ${role === "clinic" ? "border-[#087F78] bg-white shadow-sm" : "border-[#E5EAE9] bg-white"}`}
        >
          <h3 className="text-xl font-semibold text-[#102A36]">I Own A Clinic</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            Discover how much additional revenue your unused dental chairs and treatment rooms could generate.
          </p>
          <span className="mt-4 inline-flex text-sm font-medium text-[#087F78]">Calculate Clinic Revenue</span>
        </button>
        <button
          type="button"
          onClick={() => setRole("practitioner")}
          aria-pressed={role === "practitioner"}
          className={`rounded-3xl border p-6 text-left ${role === "practitioner" ? "border-[#087F78] bg-white shadow-sm" : "border-[#E5EAE9] bg-white"}`}
        >
          <h3 className="text-xl font-semibold text-[#102A36]">I Am A Practitioner</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            Explore your potential earnings from independent practice and visiting clinical assignments.
          </p>
          <span className="mt-4 inline-flex text-sm font-medium text-[#087F78]">Calculate My Earnings</span>
        </button>
      </div>
      <div className="mt-6 rounded-3xl border border-[#E5EAE9] bg-white p-6">
        {role === "clinic" ? (
          <label className="block text-sm font-medium text-[#102A36]">
            Expected occupancy: {occupancy}%
            <input className="mt-3 w-full accent-[#087F78]" type="range" min={0} max={100} value={occupancy} onChange={(event) => setOccupancy(Number(event.target.value))} />
          </label>
        ) : (
          <label className="block text-sm font-medium text-[#102A36]">
            Patients per working day: {patients}
            <input className="mt-3 w-full accent-[#087F78]" type="range" min={0} max={20} value={patients} onChange={(event) => setPatients(Number(event.target.value))} />
          </label>
        )}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-[#FAFBFA] p-4">
            <p className="text-sm text-[#64748B]">{role === "clinic" ? "Estimated monthly rental revenue" : "Estimated monthly earnings"}</p>
            <p className="mt-1 text-2xl font-semibold text-[#102A36]">{monthly === undefined ? "Unavailable" : formatMoney(monthly)}</p>
          </div>
          <div className="rounded-2xl bg-[#FAFBFA] p-4">
            <p className="text-sm text-[#64748B]">{role === "clinic" ? "Estimated annual gross revenue" : "Estimated annual earnings"}</p>
            <p className="mt-1 text-2xl font-semibold text-[#102A36]">{annual === undefined ? "Unavailable" : formatMoney(annual)}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-[#64748B]">Editable example figures. Results are illustrative and not a guarantee of income.</p>
        <Button asChild className="mt-5">
          <Link href={`/earnings-calculator?role=${role}`} onClick={openCalculator}>
            Open the complete calculator
          </Link>
        </Button>
      </div>
    </section>
  );
}
