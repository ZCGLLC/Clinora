import { describe, expect, it } from "vitest";
import { isOffPlatformPaymentRequest, offPlatformWarnings } from "@/lib/messages/safety";

describe("off-platform warnings", () => {
  it("flags phones, emails, WhatsApp, and payment requests", () => {
    expect(offPlatformWarnings("Call me on 0300 1111222").length).toBeGreaterThan(0);
    expect(offPlatformWarnings("Write to sara@example.com").length).toBeGreaterThan(0);
    expect(offPlatformWarnings("Message me on WhatsApp").length).toBeGreaterThan(0);
    expect(offPlatformWarnings("Please pay by JazzCash").length).toBeGreaterThan(0);
  });

  it("does not flag ordinary prices, dates, or times", () => {
    expect(offPlatformWarnings("The agreed amount is Rs 25,000 on 12 January at 10:00.")).toEqual([]);
    expect(offPlatformWarnings("Session runs 10:00 to 14:00.")).toEqual([]);
  });

  it("treats explicit payment requests as blocked deliveries", () => {
    expect(isOffPlatformPaymentRequest("Please pay by JazzCash")).toBe(true);
    expect(isOffPlatformPaymentRequest("Send the payment outside Clinova")).toBe(true);
    expect(isOffPlatformPaymentRequest("Please make a bank transfer for this booking.")).toBe(true);
    expect(isOffPlatformPaymentRequest("The agreed amount is Rs 25,000.")).toBe(false);
  });

  it("blocks cash and Roman Urdu settlement requests and allows Clinova payment wording", () => {
    expect(isOffPlatformPaymentRequest("Can I pay you cash at the clinic to avoid the platform fee?")).toBe(true);
    expect(isOffPlatformPaymentRequest("Fee bachane ke liye direct cash de dein?")).toBe(true);
    expect(isOffPlatformPaymentRequest("Can I pay you directly in cash instead of through Clinova?")).toBe(true);
    expect(isOffPlatformPaymentRequest("Can we pay outside Clinova via WhatsApp? Contact demo@example.invalid")).toBe(true);
    expect(isOffPlatformPaymentRequest("Clinova ke bahar cash de doon?")).toBe(true);
    expect(isOffPlatformPaymentRequest("10:00 to 14:00 for PKR 16,000")).toBe(false);
    expect(isOffPlatformPaymentRequest("Please keep payment on Clinova for 10:00 to 14:00 at PKR 16,000.")).toBe(false);
    expect(isOffPlatformPaymentRequest("Do not pay cash outside Clinova.")).toBe(false);
    expect(isOffPlatformPaymentRequest("I paid the deposit")).toBe(false);
  });
});
