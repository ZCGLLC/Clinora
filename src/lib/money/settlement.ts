/**
 * Shared Clinova settlement math.
 * Amounts are integer paisa. Each side pays 5% of the same agreed base.
 * Fees are rounded once to the nearest paisa, with halves rounded up.
 */

export const FEE_POLICY_VERSION = "clinova-5pct-v1";
export const FEE_PERCENT = 5;

export type SettlementQuote = {
  basePaisa: number;
  payerFeePaisa: number;
  depositPaisa: number;
  recipientFeePaisa: number;
  payoutPaisa: number;
  platformFeePaisa: number;
  feePolicyVersion: string;
};

export type PartialSettlement = {
  earnedBasePaisa: number;
  refundPaisa: number;
  payoutPaisa: number;
  platformFeePaisa: number;
  payerFeePaisa: number;
  recipientFeePaisa: number;
};

export function rupeesToPaisa(rupees: number): number | null {
  if (!Number.isFinite(rupees) || rupees <= 0) return null;
  const paisa = Math.round(rupees * 100);
  if (!Number.isSafeInteger(paisa) || paisa <= 0) return null;
  if (Math.abs(rupees * 100 - paisa) > 1e-6) return null;
  return paisa;
}

export function paisaToRupees(paisa: number): number {
  return paisa / 100;
}

export function formatPkrFromPaisa(paisa: number): string {
  const sign = paisa < 0 ? "-" : "";
  const absolute = Math.abs(paisa);
  const rupees = Math.floor(absolute / 100);
  const remainder = absolute % 100;
  const formatted = rupees.toLocaleString("en-PK");
  return remainder === 0 ? `${sign}Rs ${formatted}` : `${sign}Rs ${formatted}.${String(remainder).padStart(2, "0")}`;
}

/** Nearest paisa, halves rounded up. Rejects non-positive or non-integer bases. */
export function feeOnBasePaisa(basePaisa: number): number | null {
  if (!Number.isSafeInteger(basePaisa) || basePaisa <= 0) return null;
  const scaled = basePaisa * FEE_PERCENT;
  const quotient = Math.floor(scaled / 100);
  const remainder = scaled % 100;
  return remainder >= 50 ? quotient + 1 : quotient;
}

export function quoteSettlementFromPaisa(basePaisa: number): SettlementQuote | null {
  const fee = feeOnBasePaisa(basePaisa);
  if (fee === null) return null;
  const quote: SettlementQuote = {
    basePaisa,
    payerFeePaisa: fee,
    depositPaisa: basePaisa + fee,
    recipientFeePaisa: fee,
    payoutPaisa: basePaisa - fee,
    platformFeePaisa: fee * 2,
    feePolicyVersion: FEE_POLICY_VERSION,
  };
  if (quote.depositPaisa !== quote.payoutPaisa + quote.platformFeePaisa) return null;
  if (quote.payoutPaisa < 0) return null;
  return quote;
}

export function quoteSettlement(baseRupees: number): SettlementQuote | null {
  const paisa = rupeesToPaisa(baseRupees);
  if (paisa === null) return null;
  return quoteSettlementFromPaisa(paisa);
}

export function quotePartialSettlement(
  original: SettlementQuote,
  earnedBasePaisa: number,
): PartialSettlement | null {
  if (!Number.isSafeInteger(earnedBasePaisa) || earnedBasePaisa < 0) return null;
  if (earnedBasePaisa > original.basePaisa) return null;
  if (earnedBasePaisa === 0) {
    return {
      earnedBasePaisa: 0,
      refundPaisa: original.depositPaisa,
      payoutPaisa: 0,
      platformFeePaisa: 0,
      payerFeePaisa: 0,
      recipientFeePaisa: 0,
    };
  }
  const earned = quoteSettlementFromPaisa(earnedBasePaisa);
  if (!earned) return null;
  const refundPaisa = original.depositPaisa - earned.basePaisa - earned.payerFeePaisa;
  if (refundPaisa < 0) return null;
  if (refundPaisa + earned.payoutPaisa + earned.platformFeePaisa !== original.depositPaisa) return null;
  return {
    earnedBasePaisa,
    refundPaisa,
    payoutPaisa: earned.payoutPaisa,
    platformFeePaisa: earned.platformFeePaisa,
    payerFeePaisa: earned.payerFeePaisa,
    recipientFeePaisa: earned.recipientFeePaisa,
  };
}
