import { describe, expect, it } from "vitest";
import {
  feeOnBasePaisa,
  quotePartialSettlement,
  quoteSettlement,
  quoteSettlementFromPaisa,
  rupeesToPaisa,
} from "@/lib/money/settlement";

describe("settlement quotes", () => {
  it("matches the visiting hire example", () => {
    const quote = quoteSettlement(25000);
    expect(quote).toMatchObject({
      basePaisa: 2_500_000,
      payerFeePaisa: 125_000,
      depositPaisa: 2_625_000,
      recipientFeePaisa: 125_000,
      payoutPaisa: 2_375_000,
      platformFeePaisa: 250_000,
    });
  });

  it("matches the space rental example", () => {
    const quote = quoteSettlement(16000);
    expect(quote).toMatchObject({
      payerFeePaisa: 80_000,
      depositPaisa: 1_680_000,
      payoutPaisa: 1_520_000,
      platformFeePaisa: 160_000,
    });
  });

  it("rounds a half paisa fee up", () => {
    expect(feeOnBasePaisa(10)).toBe(1);
    expect(feeOnBasePaisa(9)).toBe(0);
    expect(quoteSettlementFromPaisa(9)?.payoutPaisa).toBe(9);
  });

  it("rejects zero, negative, and malformed prices", () => {
    expect(quoteSettlement(0)).toBeNull();
    expect(quoteSettlement(-10)).toBeNull();
    expect(quoteSettlement(Number.NaN)).toBeNull();
    expect(quoteSettlement(Number.POSITIVE_INFINITY)).toBeNull();
    expect(rupeesToPaisa(10.001)).toBeNull();
  });

  it("settles the partial dispute example", () => {
    const original = quoteSettlement(25000)!;
    const partial = quotePartialSettlement(original, 1_000_000);
    expect(partial).toMatchObject({
      refundPaisa: 1_575_000,
      payoutPaisa: 950_000,
      platformFeePaisa: 100_000,
    });
    expect(partial!.refundPaisa + partial!.payoutPaisa + partial!.platformFeePaisa).toBe(original.depositPaisa);
  });

  it("returns the full deposit and no fees on a full refund", () => {
    const original = quoteSettlement(16000)!;
    const refund = quotePartialSettlement(original, 0);
    expect(refund).toMatchObject({ refundPaisa: original.depositPaisa, payoutPaisa: 0, platformFeePaisa: 0 });
  });
});
