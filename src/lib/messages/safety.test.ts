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

describe("contextual off-platform payment policy", () => {
  const blocked = [
    "Can I settle in cash when I arrive so we can skip the commission?",
    "Can I pay you cash at the clinic to avoid the platform fee?",
    "Clinova ke bahar cash de doon?",
    "Fee bachane ke liye direct cash de dein?",
    "کلینووا کی فیس بچانے کے لیے براہ راست نقد ادائیگی کر دیں؟",
    "Let's skip the platform fee and I'll hand you cash.",
    "Could we settle this outside Clinova?",
    "I'll transfer the money directly to your account.",
    "CASH   payment at the clinic works for me",
    "We can pay in cash so we don't pay the commission.",
    "Commission bachane ke liye seedha paise bhej do",
    "App ke bahar payment kar lete hain",
    "Main aapko cash de dunga",
    "کمیشن بچانے کے لیے کیش دے دیں",
    "کلینووا کے باہر ادائیگی کر لیتے ہیں",
    "میرے بینک اکاؤنٹ میں پیسے بھیج دیں",
    "Do not worry, just pay me cash at the clinic.",
    "Pay\u200b me in c\u200bash outside Clinova",
  ];
  const allowed = [
    "Do not pay cash outside Clinova.",
    "Please keep payment on Clinova for 10:00 to 14:00 at PKR 16,000.",
    "Payment Clinova par hi karein, bahar cash na dein.",
    "ادائیگی صرف کلینووا پر کریں۔",
    "I paid the deposit.",
    "Please fund the deposit before the deadline.",
    "Cash flow is tight this month, can we move the session to Friday?",
    "Never send money outside Clinova.",
    "The 5% fee is included in the deposit.",
    "Can we meet at the clinic at 10:00?",
    "Clinova par payment kar dein, kal 10 baje session hai.",
    "Bahar cash mat dena.",
    "کلینووا کے باہر نقد ادائیگی نہ کریں۔",
    "براہ کرم ڈپازٹ وقت پر ادا کریں۔",
    "I will send the updated offer directly in this chat.",
    "Your account shows the deposit as held.",
  ];
  it.each(blocked)("blocks %s", (text) => expect(isOffPlatformPaymentRequest(text)).toBe(true));
  it.each(allowed)("allows %s", (text) => expect(isOffPlatformPaymentRequest(text)).toBe(false));
});
