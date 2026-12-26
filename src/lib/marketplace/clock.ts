/**
 * Marketplace clock. Tests can freeze time with CLINOVA_TEST_NOW
 * as an ISO timestamp. Production and the demonstration use the real clock.
 */
let demoClockIso: string | undefined;

/** Demonstration pages can pin the clock without changing the process environment. */
export function setDemoClock(iso: string | undefined): void {
  demoClockIso = iso;
}

export function marketplaceNow(): Date {
  const frozen = demoClockIso || process.env.CLINOVA_TEST_NOW;
  if (frozen) {
    const parsed = new Date(frozen);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export function marketplaceNowMs(): number {
  return marketplaceNow().getTime();
}
