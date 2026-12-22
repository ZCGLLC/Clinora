"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPKR } from "@/lib/utils";

function readNumber(value: string, min: number, max: number): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

export function RevenueCalculator() {
  const [chairs, setChairs] = useState("2");
  const [hours, setHours] = useState("4");
  const [days, setDays] = useState("25");
  const [rate, setRate] = useState("3000");
  const [utilization, setUtilization] = useState("50");
  const [costs, setCosts] = useState("0");

  const result = useMemo(() => {
    const chairCount = readNumber(chairs, 1, 40);
    const hoursPerDay = readNumber(hours, 0.5, 24);
    const daysPerMonth = readNumber(days, 1, 31);
    const hourlyRate = readNumber(rate, 0, 100000);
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
    const availableHours = chairCount * hoursPerDay * daysPerMonth;
    const bookedHours = availableHours * (utilizationPercent / 100);
    const gross = bookedHours * hourlyRate;
    return {
      availableHours,
      bookedHours,
      gross,
      contribution: gross - operatingCosts,
    };
  }, [chairs, costs, days, hours, rate, utilization]);

  return (
    <div className="rounded-3xl border border-[#E5EAE9] bg-white p-6 md:p-8">
      <h2 className="text-2xl font-semibold text-[#102A36]">Revenue potential calculator</h2>
      <p className="mt-2 text-sm text-[#64748B]">
        Illustrative estimate only. Results are not a guarantee of income.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Field label="Available chairs" value={chairs} onChange={setChairs} min={1} max={40} />
        <Field label="Available hours per day" value={hours} onChange={setHours} min={0.5} max={24} step="0.5" />
        <Field label="Available days per month" value={days} onChange={setDays} min={1} max={31} />
        <Field label="Hourly rental rate (PKR)" value={rate} onChange={setRate} min={0} max={100000} />
        <Field label="Expected utilization (%)" value={utilization} onChange={setUtilization} min={0} max={100} />
        <Field label="Additional monthly operating costs (PKR)" value={costs} onChange={setCosts} min={0} />
      </div>
      {result ? (
        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          <Stat label="Available monthly chair hours" value={result.availableHours.toFixed(0)} />
          <Stat label="Estimated booked hours" value={result.bookedHours.toFixed(0)} />
          <Stat label="Potential gross monthly rental revenue" value={formatPKR(result.gross)} />
          <Stat label="Estimated monthly contribution after entered costs" value={formatPKR(result.contribution)} />
        </dl>
      ) : (
        <p className="mt-6 text-sm text-[#B45309]">
          Enter chairs, hours up to 24, days up to 31, a rate, utilization from 0 to 100, and costs of zero or more.
        </p>
      )}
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
