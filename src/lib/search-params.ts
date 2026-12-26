export type RawSearchParams = Record<string, string | string[] | undefined>;

export const COMPARE_LIMIT = 3;

export function firstSearchValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value.filter((item) => item.trim()).join(",");
  }
  return value?.trim() ? value : "";
}

export function parseCompareIds(
  value: string | string[] | undefined,
  limit = COMPARE_LIMIT,
): string[] {
  const raw = Array.isArray(value) ? value.join(",") : value || "";
  const ids: string[] = [];
  for (const part of raw.split(",")) {
    const id = part.trim();
    if (!id || ids.includes(id)) continue;
    ids.push(id);
    if (ids.length >= limit) break;
  }
  return ids;
}

export function normalizeSearchParams(params: RawSearchParams): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    const joined = key === "compare" || key === "ids" ? parseCompareIds(value).join(",") : firstSearchValue(value);
    if (joined) next[key] = joined;
  }
  if (next.compare) {
    next.compare = parseCompareIds(next.compare).join(",");
    if (!next.compare) delete next.compare;
  }
  return next;
}

export function searchParamsNeedCanonicalization(
  raw: RawSearchParams,
  normalized: Record<string, string>,
): boolean {
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) return true;
    if ((key === "compare" || key === "ids") && typeof value === "string") {
      if (parseCompareIds(value).join(",") !== value) return true;
    }
  }
  const rawCompare = firstSearchValue(raw.compare);
  if ((normalized.compare || "") !== parseCompareIds(rawCompare).join(",")) return true;
  return false;
}

export function hrefWithParams(path: string, params: Record<string, string>): string {
  const query = new URLSearchParams(params).toString();
  return query ? `${path}?${query}` : path;
}

export function withoutSearchKeys(
  params: Record<string, string>,
  keys: string[],
): Record<string, string> {
  const next = { ...params };
  for (const key of keys) delete next[key];
  return next;
}

export function compareSelectionHref(
  path: string,
  params: Record<string, string>,
  ids: string[],
): string {
  const next = withoutSearchKeys(params, ["compare"]);
  if (ids.length > 0) next.compare = parseCompareIds(ids.join(",")).join(",");
  return hrefWithParams(path, next);
}
