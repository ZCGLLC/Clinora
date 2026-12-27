"use client";

import Link from "@/components/ui/link";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculateClinic, defaultClinicInput, emptyClinicExpenses } from "@/lib/finance/clinic";
import { formatMoney, readNumber } from "@/lib/finance/numbers";

export function RevenueCalculator() {
  const [chairs, setChairs] = useState("2");
  const [hours, setHours] = useState("4");
  const [days, setDays] = useState("25");
  const [rate, setRate] = useState("3000");
  const [utilization, setUtilization] = useState("50");
  const [costs, setCosts] = useState("0");

  const result = useMemo(() => {
    const chairCount = readNumber(chairs, 1, 50);
    const hoursPerDay = readNumber(hours, 1, 24);
    const daysPerMonth = readNumber(days, 1, 31);
    const hourlyRate = readNumber(rate, 100, 100000);
    const utilizationPercent = readNumber(utilization, 0, 100);
    const operatingCosts = readNumber(costs, 0, 100000000);
    if (
      chairCount === null ||
      hoursPerDay === null ||
      daysPerMonth === null ||
      hourlyRate === null ||
      utilizationPercent === null ||
      operatingCosts === null
    ) {
      return null;
    }
    return calculateClinic({
      ...defaultClinicInput(),
      spaceCount: chairCount,
      hoursPerDay,
      daysPerMonth,
      hourlyRate,
      occupancyPercent: utilizationPercent,
      expenses: { ...emptyClinicExpenses(), other: operatingCosts },
      commissionPercent: 5,
      multiSpace: false,
    });
  }, [chairs, costs, days, hours, rate, utilization]);

  return (
    <div className="rounded-3xl border border-[#E5EAE9] bg-white p-6 md:p-8">
      <h2 className="text-2xl font-semibold text-[#102A36]">Revenue Potential Calculator</h2>
      <p className="mt-2 text-sm text-[#64748B]">
        Illustrative estimate only. Results are not a guarantee of income. Default figures are editable examples.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Field label="Available chairs" value={chairs} onChange={setChairs} min={1} max={50} />
        <Field label="Available hours per day" value={hours} onChange={setHours} min={1} max={24} step="0.5" />
        <Field label="Available days per month" value={days} onChange={setDays} min={1} max={31} />
        <Field label="Hourly rental rate (PKR)" value={rate} onChange={setRate} min={100} max={100000} />
        <Field label="Expected utilization (%)" value={utilization} onChange={setUtilization} min={0} max={100} />
        <Field label="Additional monthly operating costs (PKR)" value={costs} onChange={setCosts} min={0} />
      </div>
      {result ? (
        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          <Stat label="Available monthly chair hours" value={result.availableHours.toFixed(0)} />
          <Stat label="Estimated booked hours" value={result.bookedHours.toFixed(0)} />
          <Stat label="Potential gross monthly rental revenue" value={formatMoney(result.grossMonthlyRevenue)} />
          <Stat label="Estimated monthly contribution after entered costs" value={formatMoney(result.netMonthlyContribution)} />
        </dl>
      ) : (
        <p className="mt-6 text-sm text-[#B45309]">
          Enter chairs, hours from 1 to 24, days up to 31, a rate from Rs 100, utilization from 0 to 100, and costs of zero or more.
        </p>
      )}
      <p className="mt-5 text-sm">
        <Link href="/earnings-calculator?role=clinic" className="font-medium text-[#087F78] hover:underline">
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
  step,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: string;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Input className="mt-1.5" type="number" min={min} max={max} step={step} value={value} onChange={(e) => onChange(e.target.value)} />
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
