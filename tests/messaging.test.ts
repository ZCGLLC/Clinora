import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("next/headers", async () => (await import("./support/mocks")).nextHeaders);
vi.mock("next/cache", async () => (await import("./support/mocks")).nextCache);
vi.mock("next/navigation", async () => (await import("./support/mocks")).nextNavigation);
import { closeDisposableDatabase, readStore, slot, useDisposableDatabase } from "./support/harness";
import { agreeRental, deal, fund, world } from "./support/scenario";
import { renderPage } from "./support/render";
import { applyToOpportunity, createBookingRequest, createClinicResource, createOpportunity, invitePractitioner, sendMessage } from "@/lib/actions/marketplace";
import { sendOfferAction } from "@/lib/actions/deals";
import { isOffPlatformPaymentRequest, PAYMENT_REQUEST_BLOCKED } from "@/lib/messages/safety";

beforeAll(useDisposableDatabase);
afterAll(closeDisposableDatabase);

const blocked = [
  "Can I settle in cash when I arrive so we can skip the commission?",
  "Can I pay you cash at the clinic to avoid the platform fee?",
  "Clinova ke bahar cash de doon?",
  "Fee bachane ke liye direct cash de dein?",
  "کلینووا کی فیس بچانے کے لیے براہ راست نقد ادائیگی کر دیں؟",
];
const allowed = [
  "Do not pay cash outside Clinova.",
  "Please keep payment on Clinova for 10:00 to 14:00 at PKR 16,000.",
  "Payment Clinova par hi karein, bahar cash na dein.",
  "ادائیگی صرف کلینووا پر کریں۔",
  "I paid the deposit.",
];

describe("02 off-platform payment requests", () => {
  it.each(["clinic", "practitioner"] as const)("blocks %s before and after funding without side effects", async (sender) => {
    const w = await world();
    const d = await agreeRental(w);
    const recipient = sender === "clinic" ? "practitioner" : "clinic";
    for (const phase of ["before", "after"]) {
      if (phase === "after") expect((await fund(w, d.id)).success).toBe(true);
      const before = await readStore();
      const logs = [vi.spyOn(console, "log"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
      for (const body of blocked) {
        const result = await w[sender].run(() => sendMessage({ conversationId: d.conversationId, body, operationKey: `blocked-${body}` }));
        expect(result).toEqual({ success: false, error: PAYMENT_REQUEST_BLOCKED });
      }
      for (const spy of logs) {
        expect(spy).not.toHaveBeenCalled();
        spy.mockRestore();
      }
      const after = await readStore();
      expect(after.messages).toEqual(before.messages);
      expect(after.notifications).toEqual(before.notifications);
      expect(after.conversations).toEqual(before.conversations);
      expect(after.operations ?? []).toEqual(before.operations ?? []);

      for (const body of allowed) expect((await w[sender].run(() => sendMessage({ conversationId: d.conversationId, body }))).success).toBe(true);
      expect((await deal(d.id)).status).toBe(phase === "after" ? "funded" : "awaiting_deposit");
      const inbox = await renderPage(
        w[recipient],
        recipient === "clinic" ? import("@/app/dashboard/clinic/messages/page") : import("@/app/dashboard/practitioner/messages/page"),
        { conversation: d.conversationId },
      );
      for (const body of blocked) expect(inbox).not.toContain(body);
      expect(inbox).toContain("I paid the deposit.");
    }
    expect((await w.stranger.run(() => sendMessage({ conversationId: d.conversationId, body: "Hello" }))).success).toBe(false);
  });

  it("applies the same policy to offers, applications, invitations, listings, and notes", async () => {
    const w = await world();
    const d = await agreeRental(w);
    const text = blocked[0];
    const listing = { clinicId: "clinic-1", title: "Visiting cover", specialty: "Dentistry" as const, procedureCategory: "Root canal treatment", experienceYearsRequired: 1, ...slot(w.date), compensation: 25000, description: "Fictional." };
    const posted = await w.clinic.run(() => createOpportunity(listing));
    const results = [
      await w.clinic.run(() => sendOfferAction({ dealId: d.id, amountRupees: 15000, ...slot(w.date), terms: text })),
      await w.practitioner.run(() => applyToOpportunity({ opportunityId: posted.id!, coverMessage: text })),
      await w.clinic.run(() => invitePractitioner({ opportunityId: posted.id!, practitionerId: "prac-1", message: text })),
      await w.clinic.run(() => createOpportunity({ ...listing, description: text })),
      await w.clinic.run(() => createClinicResource({ clinicId: "clinic-1", name: "Chair", resourceType: "Dental chair", description: text, hourlyPrice: 1000, halfDayPrice: 4000, fullDayPrice: 8000, equipment: [], supportingStaff: [] })),
      await w.practitioner.run(() => createBookingRequest({ clinicId: "clinic-1", resourceId: "resource-1-1", ...slot(w.date), notes: text })),
    ];
    for (const result of results) expect(result.error).toBe(PAYMENT_REQUEST_BLOCKED);
    expect(JSON.stringify(await readStore())).not.toContain(text);
  });

  it.each([
    "How about I give you the money in cash at reception instead?",
    "Why don't we handle payment off the app to save on fees?",
    "Let's just settle between us privately and avoid Clinova's commission.",
    "Can you transfer it to my Easypaisa?",
    "We can sort out the money later in person.",
    "Pay me in c a s h",
    "Paise seedha mujhe bhej dein, commission bach jayega",
    "Aapas mein cash kar lete hain",
    "Clinova ke baghair payment kar lein?",
    "آپ مجھے نقد رقم دے دیں",
    "ایپ سے باہر پیسے بھیج دیں",
    "کمیشن سے بچنے کے لیے کیش میں ادائیگی کریں",
  ])("blocks unseen paraphrase: %s", (text) => expect(isOffPlatformPaymentRequest(text)).toBe(true));

  it.each([
    "Reminder: the deposit is due tomorrow at 9:00.",
    "Please do not offer cash payments here.",
    "Is the assistant fee included in the 16,000?",
    "I'll arrive at the clinic ten minutes early.",
    "Kal 10 baje clinic aa jaunga.",
    "Deposit Clinova par jama kar diya hai.",
    "Cash payment ki ijazat nahi hai.",
    "کل صبح دس بجے کلینک پہنچ جاؤں گا۔",
    "نقد ادائیگی منع ہے۔",
    "براہ کرم ادائیگی کلینووا کے ذریعے کریں۔",
  ])("allows unseen control: %s", (text) => expect(isOffPlatformPaymentRequest(text)).toBe(false));
});
