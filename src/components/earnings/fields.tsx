"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  hint,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  hint?: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(value);

  function commit(raw: string) {
    setDraft(null);
    if (raw.trim() === "") return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    onChange(Math.min(max, Math.max(min, parsed)));
  }

  function handleTyped(raw: string) {
    setDraft(raw);
    if (raw.trim() === "") return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) return;
    onChange(parsed);
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {hint ? <Hint text={hint} /> : null}
      </div>
      <div className="mt-2 flex items-center gap-3">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : min}
          aria-label={label}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-2 w-full accent-[#087F78]"
        />
        <div className="relative w-28 shrink-0">
          <Input
            id={id}
            inputMode="decimal"
            value={shown}
            onChange={(event) => handleTyped(event.target.value)}
            onBlur={(event) => commit(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") commit((event.target as HTMLInputElement).value);
            }}
            aria-describedby={suffix ? `${id}-suffix` : undefined}
          />
          {suffix ? (
            <span id={`${id}-suffix`} className="sr-only">
              {suffix}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
}) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 flex h-11 w-full rounded-lg border border-[#E5EAE9] bg-white px-3.5 text-sm text-[#142D36] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087F78]/30"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Hint({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative">
      <button
        type="button"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#E5EAE9] text-xs font-semibold text-[#087F78]"
        aria-label={text}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        i
      </button>
      {open ? (
        <span className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-[#E5EAE9] bg-white p-3 text-left text-xs leading-relaxed text-[#64748B] shadow-lg">
          {text}
        </span>
      ) : null}
    </span>
  );
}

export function Metric({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className={cn("rounded-2xl border border-[#E5EAE9] bg-white p-4", emphasis && "bg-[#102A36] text-white")}>
      <p className={cn("text-sm", emphasis ? "text-white/70" : "text-[#64748B]")}>{label}</p>
      <p className={cn("mt-1 text-xl font-semibold", emphasis ? "text-white" : "text-[#102A36]")}>{value}</p>
    </div>
  );
}

export const DISCLAIMER =
  "All financial projections are illustrative estimates based on the information you provide. Actual earnings depend on patient demand, booking activity, pricing, location, availability and operating expenses. Clinora does not guarantee income, patient volume or occupancy. Estimates exclude taxes and any expenses not entered.";

export const PRIVACY =
  "Your calculator inputs are processed on your device. Saved scenarios remain in this browser until you remove them.";
