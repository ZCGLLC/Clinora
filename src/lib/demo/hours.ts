import { WEEKDAYS } from "@/lib/demo/constants";
import type { Booking, Clinic, WeeklyAvailability } from "@/types";

export type Weekday = (typeof WEEKDAYS)[number];

export function weekdayInKarachi(iso: string | Date): Weekday {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return date
    .toLocaleDateString("en-US", { weekday: "long", timeZone: "Asia/Karachi" })
    .toLowerCase() as Weekday;
}

export function dateKeyInKarachi(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function timeInKarachi(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function parseHourRanges(value: string | undefined): { start: string; end: string }[] {
  if (!value || /^closed$/i.test(value.trim())) return [];
  const ranges: { start: string; end: string }[] = [];
  for (const part of value.replace(/–/g, "-").split(",")) {
    const match = part.trim().match(/^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
    if (!match) return [];
    const start = padTime(match[1]);
    const end = padTime(match[2]);
    if (minutes(end) <= minutes(start)) return [];
    ranges.push({ start, end });
  }
  return ranges;
}

export function parseHours(value: string | undefined): { start: string; end: string } | null {
  const ranges = parseHourRanges(value);
  if (ranges.length === 0) return null;
  return { start: ranges[0].start, end: ranges[ranges.length - 1].end };
}

export function clinicRangesForDate(clinic: Clinic, date: string): { start: string; end: string }[] {
  if (clinic.closures?.includes(date)) return [];
  const weekday = weekdayInKarachi(`${date}T12:00:00+05:00`);
  return parseHourRanges(clinic.operatingHours[weekday]);
}

export function clinicHoursForDate(clinic: Clinic, date: string): { start: string; end: string } | null {
  const ranges = clinicRangesForDate(clinic, date);
  if (ranges.length === 0) return null;
  return { start: ranges[0].start, end: ranges[ranges.length - 1].end };
}

export function weeklyOfferedHours(
  clinic: Clinic,
  resources: Array<{ available: boolean; blockedDates?: string[]; archived?: boolean }>,
  from = new Date(),
): number {
  let hours = 0;
  for (let offset = 0; offset < 7; offset += 1) {
    const candidate = new Date(from.getTime() + offset * 86400000);
    const key = dateKeyInKarachi(candidate);
    const open = clinicRangesForDate(clinic, key).reduce((sum, range) => sum + (minutes(range.end) - minutes(range.start)) / 60, 0);
    for (const resource of resources) {
      if (!resource.available || resource.archived) continue;
      if (resource.blockedDates?.includes(key)) continue;
      hours += open;
    }
  }
  return hours;
}

export function isClinicOpenOnDate(clinic: Clinic, date: string): boolean {
  return clinicHoursForDate(clinic, date) !== null;
}

export function minutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function sessionWithinHours(
  hours: { start: string; end: string } | null,
  start: string,
  end: string,
): boolean {
  if (!hours) return false;
  return minutes(start) >= minutes(hours.start) && minutes(end) <= minutes(hours.end) && minutes(end) > minutes(start);
}

export function sessionWithinClinicHours(
  clinic: Clinic,
  startAt: string,
  endAt: string,
): { ok: boolean; reason?: string } {
  const date = dateKeyInKarachi(startAt);
  const endDate = dateKeyInKarachi(endAt);
  if (date !== endDate) {
    return { ok: false, reason: "Sessions must start and end on the same day." };
  }
  const ranges = clinicRangesForDate(clinic, date);
  if (ranges.length === 0) {
    return { ok: false, reason: "The clinic is closed on the selected date." };
  }
  const start = timeInKarachi(startAt);
  const end = timeInKarachi(endAt);
  if (!ranges.some((hours) => sessionWithinHours(hours, start, end))) {
    const label = ranges.map((hours) => `${hours.start}–${hours.end}`).join(", ");
    return {
      ok: false,
      reason: `Select a time within operating hours (${label}).`,
    };
  }
  return { ok: true };
}

export function practitionerAvailableForSession(
  availability: WeeklyAvailability,
  startAt: string,
  endAt: string,
): boolean {
  const weekday = weekdayInKarachi(startAt);
  const slots = availability[weekday] ?? [];
  if (slots.length === 0) return false;
  const start = timeInKarachi(startAt);
  const end = timeInKarachi(endAt);
  return slots.some((slot) => sessionWithinHours(slot, start, end) || sessionOverlapsSlot(slot, start, end));
}

function sessionOverlapsSlot(
  slot: { start: string; end: string },
  start: string,
  end: string,
): boolean {
  return minutes(start) >= minutes(slot.start) && minutes(end) <= minutes(slot.end);
}

export function resourceHasConflict(
  bookings: Array<Pick<Booking, "resourceId" | "startAt" | "endAt" | "status">>,
  resourceId: string,
  startAt: string,
  endAt: string,
): boolean {
  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();
  return bookings.some((booking) => {
    if (booking.resourceId !== resourceId) return false;
    if (!["approved", "requested", "awaiting_deposit", "funded", "in_progress"].includes(booking.status)) return false;
    const bStart = new Date(booking.startAt).getTime();
    const bEnd = new Date(booking.endAt).getTime();
    return start < bEnd && bStart < end;
  });
}

export function nextOpenDate(clinic: Clinic, from = new Date()): string {
  for (let i = 0; i < 21; i++) {
    const candidate = new Date(from);
    candidate.setDate(from.getDate() + i);
    const key = dateKeyInKarachi(candidate);
    if (isClinicOpenOnDate(clinic, key)) return key;
  }
  return dateKeyInKarachi(from);
}

function padTime(value: string): string {
  const [h, m] = value.split(":");
  return `${h.padStart(2, "0")}:${m}`;
}
