/**
 * Marketplace clock. Tests can freeze time with CLINOVA_TEST_NOW
 * as an ISO timestamp. Production and the demonstration use the real clock.
 */
export function marketplaceNow(): Date {
  const frozen = process.env.CLINOVA_TEST_NOW;
  if (frozen) {
    const parsed = new Date(frozen);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export function marketplaceNowMs(): number {
  return marketplaceNow().getTime();
}
