import { summarizeReputation } from "@/lib/reputation/engine";
import { reputationFromStore } from "@/lib/reputation/dataset";
import type { Clinic, DemoStore, PractitionerProfile } from "@/types";

function num(value?: string): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function ratingOk(actual: number | null, minimum: number | undefined, includeNew: boolean, count: number) {
  if (minimum === undefined) return true;
  if (count === 0 || actual === null) return includeNew;
  return actual >= minimum;
}

export function clinicMatchesReputation(store: DemoStore, clinic: Clinic, params: Record<string, string | undefined>) {
  const summary = summarizeReputation(reputationFromStore(store), "clinic", clinic.id);
  const includeNew = params.includeNew === "1";
  if (!ratingOk(summary.overall, num(params.minRating), includeNew, summary.reviewCount)) return false;
  if (num(params.minReviews) !== undefined && summary.reviewCount < (num(params.minReviews) || 0)) return false;
  const categoryMin: [string, string | undefined][] = [
    ["cleanliness", params.cleanliness],
    ["equipment", params.equipmentRating],
    ["staff", params.staffRating],
    ["communication", params.communicationRating],
    ["value", params.valueRating],
  ];
  for (const [key, raw] of categoryMin) {
    const minimum = num(raw);
    const category = summary.categories.find((item) => item.key === key);
    if (!ratingOk(category?.average ?? null, minimum, includeNew, category?.count || 0)) return false;
  }
  if (num(params.minRepeat) !== undefined && (summary.repeatRate === null || summary.repeatRate < (num(params.minRepeat) || 0))) return false;
  if (num(params.minRecommend) !== undefined && (summary.recommendationPercent === null || summary.recommendationPercent < (num(params.minRecommend) || 0))) return false;
  if (num(params.minAccept) !== undefined && (summary.acceptanceRate === null || summary.acceptanceRate < (num(params.minAccept) || 0))) return false;
  if (num(params.maxCancel) !== undefined && summary.cancellationRate !== null && summary.cancellationRate > (num(params.maxCancel) || 0)) return false;
  if (num(params.maxResponse) !== undefined && (summary.responseHours === null || summary.responseHours > (num(params.maxResponse) || 0))) return false;
  return true;
}

export function practitionerMatchesReputation(store: DemoStore, practitioner: PractitionerProfile, params: Record<string, string | undefined>) {
  const summary = summarizeReputation(reputationFromStore(store), "practitioner", practitioner.id);
  const includeNew = params.includeNew === "1";
  if (!ratingOk(summary.overall, num(params.minRating), includeNew, summary.reviewCount)) return false;
  if (num(params.minReviews) !== undefined && summary.reviewCount < (num(params.minReviews) || 0)) return false;
  const categoryMin: [string, string | undefined][] = [
    ["professionalism", params.professionalism],
    ["punctuality", params.punctuality],
    ["communication", params.communicationRating],
    ["reliability", params.reliability],
  ];
  for (const [key, raw] of categoryMin) {
    const minimum = num(raw);
    const category = summary.categories.find((item) => item.key === key);
    if (!ratingOk(category?.average ?? null, minimum, includeNew, category?.count || 0)) return false;
  }
  if (num(params.minCompleted) !== undefined && summary.completedEngagements < (num(params.minCompleted) || 0)) return false;
  if (num(params.minRepeat) !== undefined && (summary.repeatRate === null || summary.repeatRate < (num(params.minRepeat) || 0))) return false;
  if (num(params.minRecommend) !== undefined && (summary.recommendationPercent === null || summary.recommendationPercent < (num(params.minRecommend) || 0))) return false;
  if (num(params.maxCancel) !== undefined && summary.cancellationRate !== null && summary.cancellationRate > (num(params.maxCancel) || 0)) return false;
  if (num(params.maxResponse) !== undefined && (summary.responseHours === null || summary.responseHours > (num(params.maxResponse) || 0))) return false;
  return true;
}

export function sortByReputation<T>(
  rows: T[],
  sort: string | undefined,
  score: (row: T) => { rating: number | null; reviews: number; completed: number; repeat: number | null; response: number | null; experience?: number; price?: number; availability?: number },
) {
  const copy = [...rows];
  switch (sort) {
    case "rating":
      return copy.sort((a, b) => (score(b).rating || 0) - (score(a).rating || 0));
    case "reviews":
      return copy.sort((a, b) => score(b).reviews - score(a).reviews);
    case "completed":
      return copy.sort((a, b) => score(b).completed - score(a).completed);
    case "repeat":
      return copy.sort((a, b) => (score(b).repeat || 0) - (score(a).repeat || 0));
    case "response":
      return copy.sort((a, b) => (score(a).response ?? 999) - (score(b).response ?? 999));
    case "experience":
      return copy.sort((a, b) => (score(b).experience || 0) - (score(a).experience || 0));
    case "price-asc":
      return copy.sort((a, b) => (score(a).price || 0) - (score(b).price || 0));
    case "price-desc":
      return copy.sort((a, b) => (score(b).price || 0) - (score(a).price || 0));
    case "availability":
      return copy.sort((a, b) => (score(b).availability || 0) - (score(a).availability || 0));
    default:
      return copy;
  }
}

export function rankByPreference<T>(rows: T[], score: (row: T) => number) {
  return [...rows].sort((a, b) => score(b) - score(a));
}

export function matchReasons(
  priorities: string[],
  facts: Record<string, boolean>,
): string[] {
  const labels: Record<string, string> = {
    location: "Matches your preferred location.",
    availability: "Available during your requested hours.",
    equipment: "Meets your selected equipment requirements.",
    reputation: "Highly rated for the reputation signals you selected.",
    punctuality: "Highly rated for punctuality.",
    price: "Within your rental budget.",
    reliability: "Highly rated for reliability.",
    qualifications: "Lists the qualifications you asked to prioritise.",
  };
  return priorities.filter((key) => facts[key]).map((key) => labels[key] || "Matches a selected preference.");
}
