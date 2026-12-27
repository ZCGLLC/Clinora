"use client";

import Link from "@/components/ui/link";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMoney, readNumber } from "@/lib/finance/numbers";
import { compareOwnership, defaultOwnershipInput } from "@/lib/finance/ownership";

export function PracticeCostCalculator() {
  const [setup, setSetup] = useState("8000000");
  const [rent, setRent] = useState("250000");
  const [staff, setStaff] = useState("180000");
  const [equipment, setEquipment] = useState("40000");
  const [hours, setHours] = useState("80");
  const [rate, setRate] = useState("3500");

  const result = useMemo(() => {
    const setupCost = readNumber(setup, 0, 500000000);
    const monthlyRent = readNumber(rent, 0, 100000000);
    const staffCost = readNumber(staff, 0, 100000000);
    const equipmentCost = readNumber(equipment, 0, 100000000);
    const workingHours = readNumber(hours, 1, 400);
    const hourlyRate = readNumber(rate, 100, 100000);
    if (
      setupCost === null ||
      monthlyRent === null ||
      staffCost === null ||
      equipmentCost === null ||
      workingHours === null ||
      hourlyRate === null
    ) {
      return null;
    }
    const days = workingHours <= 24 ? 1 : Math.ceil(workingHours / 24);
    const hoursPerDay = workingHours / days;
    const comparison = compareOwnership({
      ...defaultOwnershipInput(),
      ownUpfront: {
        ...defaultOwnershipInput().ownUpfront,
        deposit: 0,
        renovation: 0,
        chairs: setupCost,
        instruments: 0,
        furniture: 0,
        sterilization: 0,
        technology: 0,
        licensing: 0,
        inventory: 0,
        marketing: 0,
        other: 0,
      },
      ownMonthly: {
        rent: monthlyRent,
        staff: staffCost,
        utilities: 0,
        maintenance: equipmentCost,
        cleaning: 0,
        consumables: 0,
        marketing: 0,
        software: 0,
        financing: 0,
        other: 0,
      },
      hourlyRate,
      rentalHoursPerDay: hoursPerDay,
      workingDays: days,
      rentEquipment: 0,
      rentStaff: 0,
      rentConsumables: 0,
      rentOther: 0,
      rentUpfront: 0,
    });
    if (!comparison) return null;
    return {
      setup: setupCost,
      ownership: comparison.owningMonthly,
      rental: comparison.rentingMonthly,
      difference: comparison.monthlyExpenseDifference,
    };
  }, [equipment, hours, rate, rent, setup, staff]);

  return (
    <div className="rounded-3xl border border-[#E5EAE9] bg-white p-6 md:p-8">
      <h2 className="text-2xl font-semibold text-[#102A36]">Practice Cost Comparison</h2>
      <p className="mt-2 text-sm text-[#64748B]">
        Editable assumptions for illustration. Upfront investment is shown separately from monthly costs.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Field label="Estimated clinic setup cost (PKR)" value={setup} onChange={setSetup} min={0} />
        <Field label="Monthly premises rent (PKR)" value={rent} onChange={setRent} min={0} />
        <Field label="Monthly staff expenses (PKR)" value={staff} onChange={setStaff} min={0} />
        <Field label="Equipment and maintenance (PKR)" value={equipment} onChange={setEquipment} min={0} />
        <Field label="Expected independent working hours" value={hours} onChange={setHours} min={1} max={400} />
        <Field label="Average hourly clinic rental rate (PKR)" value={rate} onChange={setRate} min={100} />
      </div>
      {result ? (
        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          <Stat label="Estimated upfront investment" value={formatMoney(result.setup)} />
          <Stat label="Estimated monthly ownership costs" value={formatMoney(result.ownership)} />
          <Stat label="Estimated monthly rental costs" value={formatMoney(result.rental)} />
          <Stat label="Illustrative monthly cost difference" value={formatMoney(result.difference)} />
        </dl>
      ) : (
        <p className="mt-6 text-sm text-[#B45309]">
          Enter non-negative costs, at least one working hour, and an hourly rental rate to compare estimates.
        </p>
      )}
      <p className="mt-5 text-sm">
        <Link href="/earnings-calculator?role=practitioner" className="font-medium text-[#087F78] hover:underline">
          Open the full earnings calculator
        </Link>
      </p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Input className="mt-1.5" type="number" min={min} max={max} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[#FAFBFA] p-4">
      <dt className="text-sm text-[#64748B]">{label}</dt>
      <dd className="mt-1 text-xl font-semibold text-[#102A36]">{value}</dd>
    </div>
  );
}
