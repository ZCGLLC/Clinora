"use client";

import { formatMoney } from "@/lib/finance/numbers";

const TEAL = "#087F78";
const NAVY = "#102A36";
const SOFT = "#DDF3EE";
const MUTED = "#94A3B8";

export function BarChart({
  title,
  rows,
  highlight,
}: {
  title: string;
  rows: { label: string; value: number }[];
  highlight?: string;
}) {
  const max = Math.max(1, ...rows.map((row) => Math.abs(row.value)));
  return (
    <figure className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
      <figcaption className="text-sm font-semibold text-[#102A36]">{title}</figcaption>
      <div className="mt-4 space-y-3">
        {rows.map((row) => {
          const width = `${Math.max(2, (Math.abs(row.value) / max) * 100)}%`;
          const active = highlight === row.label;
          return (
            <div key={row.label}>
              <div className="mb-1 flex justify-between gap-3 text-xs text-[#64748B]">
                <span>{row.label}</span>
                <span>{formatMoney(row.value)}</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#F3F6F5]">
                <div
                  className="h-2.5 rounded-full"
                  style={{
                    width,
                    background: row.value < 0 ? "#B45309" : active ? NAVY : TEAL,
                  }}
                  title={`${row.label}: ${formatMoney(row.value)}`}
                />
              </div>
            </div>
          );
        })}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th>{row.label}</th>
              <td>{formatMoney(row.value)}</td>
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
}: {
  title: string;
  points: { label: string; value: number }[];
  second?: { label: string; value: number }[];
}) {
  const width = 320;
  const height = 140;
  const values = [...points, ...(second ?? [])].map((point) => point.value);
  const min = Math.min(0, ...values);
  const max = Math.max(1, ...values);
  const span = max - min || 1;
  const pathFor = (series: { value: number }[]) =>
    series
      .map((point, index) => {
        const x = series.length === 1 ? 0 : (index / (series.length - 1)) * width;
        const y = height - ((point.value - min) / span) * (height - 8) - 4;
        return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  return (
    <figure className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
      <figcaption className="text-sm font-semibold text-[#102A36]">{title}</figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} className="mt-3 h-36 w-full" role="img" aria-label={title}>
        <path d={pathFor(points)} fill="none" stroke={TEAL} strokeWidth="2.5" />
        {second ? <path d={pathFor(second)} fill="none" stroke={NAVY} strokeWidth="2.5" /> : null}
      </svg>
      <div className="mt-2 flex gap-4 text-xs text-[#64748B]">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full" style={{ background: TEAL }} />
          {title}
        </span>
        {second ? (
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: NAVY }} />
            Comparison
          </span>
        ) : null}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {points.map((point, index) => (
            <tr key={point.label}>
              <th>{point.label}</th>
              <td>{formatMoney(point.value)}</td>
              {second?.[index] ? <td>{formatMoney(second[index].value)}</td> : null}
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
  const positive = rows.filter((row) => row.value > 0);
  const total = positive.reduce((sum, row) => sum + row.value, 0) || 1;
  const colors = [TEAL, NAVY, "#7FD4CB", SOFT, MUTED, "#B45309"];
  return (
    <figure className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
      <figcaption className="text-sm font-semibold text-[#102A36]">{title}</figcaption>
      <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-[#F3F6F5]">
        {positive.map((row, index) => (
          <div
            key={row.label}
            title={`${row.label}: ${formatMoney(row.value)}`}
            style={{ width: `${(row.value / total) * 100}%`, background: colors[index % colors.length] }}
          />
        ))}
      </div>
      <ul className="mt-3 space-y-1 text-xs text-[#64748B]">
        {rows.map((row) => (
          <li key={row.label} className="flex justify-between gap-3">
            <span>{row.label}</span>
            <span>{formatMoney(row.value)}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
