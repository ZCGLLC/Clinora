export function formatCount(count: number, singular: string, plural = `${singular}s`): string {
  const safe = Number.isFinite(count) ? count : 0;
  return `${safe} ${safe === 1 ? singular : plural}`;
}

export function formatHours(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || !Number.isFinite(hours)) return "Not enough data yet";
  const rounded = Math.round(hours * 10) / 10;
  return formatCount(rounded, "hour");
}

export function formatYears(years: number): string {
  return formatCount(years, "year");
}
