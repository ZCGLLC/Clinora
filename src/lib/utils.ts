import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { brand } from "@/lib/brand";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPKR(amount: number): string {
  return new Intl.NumberFormat(brand.locale, {
    style: "currency",
    currency: brand.currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(
  value: string | Date,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(brand.locale, {
    timeZone: brand.timezone,
    ...options,
  }).format(date);
}

export function formatTime(value: string | Date): string {
  return formatDate(value, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatSessionRange(start: string | Date, end: string | Date): string {
  const startDate = typeof start === "string" ? new Date(start) : start;
  const endDate = typeof end === "string" ? new Date(end) : end;
  const sameDay = formatDate(startDate) === formatDate(endDate);
  if (sameDay) {
    return `${formatDate(startDate)} · ${formatTime(startDate)} – ${formatTime(endDate)}`;
  }
  return `${formatDateTime(startDate)} – ${formatDateTime(endDate)}`;
}

export function formatDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: brand.timezone,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value || "";
  const dayPeriod = read("dayPeriod").toLowerCase();
  return `${read("day")} ${read("month")} ${read("year")}, ${read("hour")}:${read("minute")} ${dayPeriod} PKT`;
}

const EVENT_LABELS: Record<string, string> = {
  funding_failed: "Payment failed",
  cancellation_requested: "Cancellation requested",
  cancellation_withdrawn: "Cancellation request withdrawn",
  cancellation_declined: "Cancellation declined",
  funded: "Deposit received",
  cancelled: "Cancelled",
  released: "Payout released",
  refunded: "Refund completed",
  proposed: "Terms proposed",
  offer_sent: "Offer sent",
  offer_withdrawn: "Offer withdrawn",
  offer_declined: "Offer declined",
  agreed: "Terms agreed",
  started: "Session started",
  completion_requested: "Completion requested",
  expired: "Expired",
  funding_pending: "Payment processing",
};

export function formatEventLabel(action: string): string {
  return EVENT_LABELS[action] || action.replaceAll("_", " ").replace(/^\w/, (letter) => letter.toUpperCase());
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function initials(name: string): string {
  return name
    .replace(/^Dr\.\s+/i, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Street address without repeating the neighbourhood already shown separately. */
export function formatClinicLocation(
  address: string,
  area: string,
  city: string,
): string {
  const street = address
    .replace(new RegExp(`,?\\s*${escapeRegExp(area)}\\s*$`, "i"), "")
    .replace(new RegExp(`,?\\s*${escapeRegExp(city)}\\s*$`, "i"), "")
    .trim()
    .replace(/,\s*$/, "");
  return [street, area, city].filter(Boolean).join(", ");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
