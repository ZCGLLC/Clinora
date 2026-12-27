"use client";

import { useState } from "react";
import { formatMoney, formatPercent } from "@/lib/finance/numbers";

const TEAL = "#087F78";
const NAVY = "#102A36";
const SOFT = "#7FD4CB";
const MUTED = "#94A3B8";
const GOLD = "#B45309";

function money(value: number) {
  return Number.isFinite(value) ? formatMoney(value) : "Unavailable";
}

function chartValue(label: string, value: number) {
  if (!Number.isFinite(value)) return "Unavailable";
  if (/percent/i.test(label)) return formatPercent(value);
  return formatMoney(value);
}

function percentChart(rows: { label: string }[]) {
  return rows.length > 0 && rows.every((row) => /percent/i.test(row.label));
}

function PeriodToggle({
  period,
  onChange,
}: {
  period: "monthly" | "annual";
  onChange: (period: "monthly" | "annual") => void;
}) {
  return (
    <div className="mt-3 flex gap-2" role="group" aria-label="Projection period">
      {(["monthly", "annual"] as const).map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onChange(item)}
          className={`rounded-full px-3 py-1.5 text-xs capitalize ${period === item ? "bg-[#102A36] text-white" : "border border-[#E5EAE9] bg-white text-[#64748B]"}`}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function BarChart({
  title,
  rows,
  highlight,
  scalable = false,
}: {
  title: string;
  rows: { label: string; value: number }[];
  highlight?: string;
  scalable?: boolean;
}) {
  const [active, setActive] = useState<string | null>(null);
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  const factor = scalable && period === "annual" ? 12 : 1;
  const scaled = rows.map((row) => ({ ...row, value: row.value * factor }));
  const max = Math.max(1, ...scaled.map((row) => Math.abs(row.value)));
  const activeRow = scaled.find((row) => row.label === active);

  return (
    <figure className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
      <figcaption className="text-sm font-semibold text-[#102A36]">{title}</figcaption>
      <p className="mt-1 text-xs text-[#64748B]">
        {percentChart(rows)
          ? "Projected occupancy figures. These are not historical records."
          : `Projected ${scalable ? period : "monthly"} figures in PKR. These are not historical records.`}
      </p>
      {scalable ? <PeriodToggle period={period} onChange={setPeriod} /> : null}
      <div className="mt-4 space-y-3">
        {scaled.map((row) => {
          const width = `${Math.max(2, (Math.abs(row.value) / max) * 100)}%`;
          const selected = highlight === row.label || active === row.label;
          return (
            <button
              key={row.label}
              type="button"
              className="block w-full text-left"
              onMouseEnter={() => setActive(row.label)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(row.label)}
              onBlur={() => setActive(null)}
            >
              <div className="mb-1 flex justify-between gap-3 text-xs text-[#64748B]">
                <span>{row.label}</span>
                <span>{chartValue(row.label, row.value)}</span>
              </div>
              <div className="h-3 rounded-full bg-[#F3F6F5]">
                <div
                  className="h-3 rounded-full transition-[width] duration-300"
                  style={{
                    width,
                    background: row.value < 0 ? GOLD : selected ? NAVY : TEAL,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
      <p className="mt-3 min-h-5 text-xs text-[#102A36]" aria-live="polite">
        {activeRow ? `${activeRow.label}: ${chartValue(activeRow.label, activeRow.value)}` : "Hover or focus a bar for the exact projected value."}
      </p>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {scaled.map((row) => (
            <tr key={row.label}>
              <th>{row.label}</th>
              <td>{chartValue(row.label, row.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function LineChart({
  title,
  points,
  second,
  secondLabel = "Comparison",
  scalable = false,
}: {
  title: string;
  points: { label: string; value: number }[];
  second?: { label: string; value: number }[];
  secondLabel?: string;
  scalable?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  const factor = scalable && period === "annual" ? 12 : 1;
  const primary = points.map((point) => ({ ...point, value: point.value * factor }));
  const comparison = second?.map((point) => ({ ...point, value: point.value * factor }));
  const width = 320;
  const height = 160;
  const values = [...primary, ...(comparison ?? [])].map((point) => point.value);
  const min = Math.min(0, ...values, 0);
  const max = Math.max(1, ...values);
  const span = max - min || 1;
  const xFor = (index: number, length: number) => (length <= 1 ? 0 : (index / (length - 1)) * width);
  const yFor = (value: number) => height - ((value - min) / span) * (height - 16) - 8;
  const pathFor = (series: { value: number }[]) =>
    series
      .map((point, index) => `${index === 0 ? "M" : "L"}${xFor(index, series.length).toFixed(1)},${yFor(point.value).toFixed(1)}`)
      .join(" ");
  const activePoint = active === null ? null : primary[active];

  return (
    <figure className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
      <figcaption className="text-sm font-semibold text-[#102A36]">{title}</figcaption>
      <p className="mt-1 text-xs text-[#64748B]">Projected figures in PKR. Axis labels show the range of this projection.</p>
      {scalable ? <PeriodToggle period={period} onChange={setPeriod} /> : null}
      <svg viewBox={`0 0 ${width + 72} ${height + 36}`} className="mt-3 h-52 w-full" role="img" aria-label={title}>
        <text x="0" y="12" fontSize="9" fill="#64748B">{money(max)}</text>
        <text x="0" y={height} fontSize="9" fill="#64748B">{money(min)}</text>
        <g transform="translate(64 8)">
          <line x1="0" y1={height} x2={width} y2={height} stroke="#E5EAE9" />
          <path d={pathFor(primary)} fill="none" stroke={TEAL} strokeWidth="2.5" />
          {comparison ? <path d={pathFor(comparison)} fill="none" stroke={NAVY} strokeWidth="2.5" /> : null}
          {primary.map((point, index) => (
            <circle
              key={point.label}
              cx={xFor(index, primary.length)}
              cy={yFor(point.value)}
              r={active === index ? 5 : 3.5}
              fill={TEAL}
              tabIndex={0}
              role="button"
              aria-label={`${point.label}: ${money(point.value)}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
            />
          ))}
        </g>
        <text x="64" y={height + 28} fontSize="9" fill="#64748B">{primary[0]?.label || ""}</text>
        <text x={width + 20} y={height + 28} fontSize="9" fill="#64748B">{primary[primary.length - 1]?.label || ""}</text>
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#64748B]">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full" style={{ background: TEAL }} />
          {title}
        </span>
        {comparison ? (
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: NAVY }} />
            {secondLabel}
          </span>
        ) : null}
      </div>
      <p className="mt-2 min-h-5 text-xs text-[#102A36]" aria-live="polite">
        {activePoint
          ? `${activePoint.label}: ${money(activePoint.value)}${comparison?.[active ?? 0] ? ` · ${secondLabel}: ${money(comparison[active ?? 0].value)}` : ""}`
          : "Hover or focus a point for the exact projected value."}
      </p>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {primary.map((point, index) => (
            <tr key={point.label}>
              <th>{point.label}</th>
              <td>{money(point.value)}</td>
              {comparison?.[index] ? <td>{money(comparison[index].value)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function BreakdownChart({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: number }[];
}) {
  const [active, setActive] = useState<string | null>(null);
  const positive = rows.filter((row) => row.value > 0);
  const total = positive.reduce((sum, row) => sum + row.value, 0) || 1;
  const colors = [TEAL, NAVY, SOFT, "#DDF3EE", MUTED, GOLD];
  const activeRow = rows.find((row) => row.label === active);

  return (
    <figure className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
      <figcaption className="text-sm font-semibold text-[#102A36]">{title}</figcaption>
      <p className="mt-1 text-xs text-[#64748B]">Each segment uses the same totals as the summary cards.</p>
      <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-[#F3F6F5]">
        {positive.map((row, index) => (
          <button
            key={row.label}
            type="button"
            aria-label={`${row.label}: ${money(row.value)}`}
            title={`${row.label}: ${money(row.value)}`}
            className="h-4"
            style={{ width: `${(row.value / total) * 100}%`, background: colors[index % colors.length] }}
            onMouseEnter={() => setActive(row.label)}
            onFocus={() => setActive(row.label)}
            onMouseLeave={() => setActive(null)}
            onBlur={() => setActive(null)}
          />
        ))}
      </div>
      <ul className="mt-3 space-y-1 text-xs text-[#64748B]">
        {rows.map((row, index) => (
          <li key={row.label}>
            <button
              type="button"
              className="flex w-full justify-between gap-3 text-left"
              onMouseEnter={() => setActive(row.label)}
              onFocus={() => setActive(row.label)}
              onMouseLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
            >
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: colors[index % colors.length] }} />
                {row.label}
              </span>
              <span>{money(row.value)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 min-h-5 text-xs text-[#102A36]" aria-live="polite">
        {activeRow ? `${activeRow.label}: ${money(activeRow.value)}` : "Hover or focus a line for the exact amount."}
      </p>
    </figure>
  );
}
