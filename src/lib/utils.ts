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
  return formatDate(value, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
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
