"use client";

import { useMemo, useState } from "react";
import { clinicHoursForDate, dateKeyInKarachi } from "@/lib/demo/hours";
import { cn } from "@/lib/utils";
import type { Clinic, PublicBookingSlot } from "@/types";

export function AvailabilityCalendar({
  clinic,
  bookings,
  selectedDate,
  onSelectDate,
}: {
  clinic: Clinic;
  bookings: PublicBookingSlot[];
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
}) {
  const today = dateKeyInKarachi(new Date());
  const [monthOffset, setMonthOffset] = useState(0);
  const days = useMemo(() => buildMonth(monthOffset), [monthOffset]);

  return (
    <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-[#102A36]">Availability</h2>
        <div className="flex gap-2">
          <button type="button" className="rounded-lg border border-[#E5EAE9] px-3 py-1.5 text-sm" onClick={() => setMonthOffset((value) => value - 1)}>
            Previous
          </button>
          <button type="button" className="rounded-lg border border-[#E5EAE9] px-3 py-1.5 text-sm" onClick={() => setMonthOffset((value) => value + 1)}>
            Next
          </button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs text-[#64748B]">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <div key={day}>{day}</div>
        ))}
        {days.map((day, index) => {
          if (!day) return <div key={`empty-${index}`} />;
          const hours = clinicHoursForDate(clinic, day);
          const reserved = bookings.some(
            (booking) =>
              dateKeyInKarachi(booking.startAt) === day &&
              ["requested", "awaiting_deposit", "approved", "funded", "in_progress"].includes(booking.status),
          );
          const closed = !hours;
          const past = day < today;
          const selected = selectedDate === day;
          const label = past ? "Past" : closed ? "Closed" : reserved ? "Busy" : "Open";
          return (
            <button
              key={day}
              type="button"
              disabled={closed || past}
              onClick={() => onSelectDate?.(day)}
              className={cn(
                "min-h-12 rounded-lg px-0.5 py-1.5 text-[10px] leading-tight sm:text-xs",
                closed || past ? "bg-[#F3F6F5] text-[#94A3B8]" : "bg-[#DDF3EE] text-[#102A36]",
                reserved && !closed && !past ? "bg-amber-50 text-amber-800" : null,
                selected ? "ring-2 ring-[#087F78]" : null,
              )}
            >
              <span className="block font-medium">{Number(day.slice(-2))}</span>
              <span className="block truncate">{label}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-3 text-xs text-[#64748B]">
        <span>Open</span>
        <span>Busy: some sessions already requested</span>
        <span>Closed</span>
        <span>Past</span>
      </div>
    </div>
  );
}

function buildMonth(offset: number): Array<string | null> {
  const now = new Date();
  const karachi = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
  }).format(now);
  const [year, month] = karachi.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1 + offset, 1));
  const startWeekday = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: Array<string | null> = Array.from({ length: startWeekday }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    const stamp = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), day));
    cells.push(
      `${stamp.getUTCFullYear()}-${String(stamp.getUTCMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    );
  }
  return cells;
}
