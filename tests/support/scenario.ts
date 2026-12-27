import { expect } from "vitest";
import { applyToOpportunity, createBookingRequest, createOpportunity, respondToBooking, reviewApplication } from "@/lib/actions/marketplace";
import { fundDealAction, respondToOfferAction } from "@/lib/actions/deals";
import type { DemoStore } from "@/types";
import { Browser, fixtureStore, futureWeekday, loadStore, readStore, signIn, slot } from "./harness";

export type World = { clinic: Browser; practitioner: Browser; stranger: Browser; date: string };

export async function world(edit?: (store: DemoStore) => void): Promise<World> {
  const store = fixtureStore();
  store.bookings = [];
  store.applications = store.applications.filter((item) => item.practitionerId !== "prac-1");
  edit?.(store);
  await loadStore(store);
  return {
    clinic: await signIn("user-clinic-1"),
    practitioner: await signIn("user-prac-1"),
    stranger: await signIn("user-prac-5"),
    date: futureWeekday(),
  };
}

export async function deal(id: string) {
  return (await readStore()).deals!.find((item) => item.id === id)!;
}

export async function requestRental(w: World, date = w.date) {
  const created = await w.practitioner.run(() =>
    createBookingRequest({ clinicId: "clinic-1", resourceId: "resource-1-1", ...slot(date), includeAssistant: true, includeEquipment: true }),
  );
  expect(created.error).toBeUndefined();
  const store = await readStore();
  return store.deals!.find((item) => item.bookingId === created.id)!;
}

export async function agreeRental(w: World, date = w.date) {
  const proposed = await requestRental(w, date);
  const accepted = await w.clinic.run(() => respondToBooking(proposed.bookingId!, "approved"));
  expect(accepted.error).toBeUndefined();
  return deal(proposed.id);
}

export async function agreeAssignment(w: World, date = w.date, compensation = 25000) {
  const posted = await w.clinic.run(() =>
    createOpportunity({
      clinicId: "clinic-1",
      title: "Visiting dental cover",
      specialty: "Dentistry",
      procedureCategory: "Root canal treatment",
      experienceYearsRequired: 1,
      ...slot(date),
      compensation,
      description: "Fictional visiting assignment.",
    }),
  );
  expect(posted.error).toBeUndefined();
  const applied = await w.practitioner.run(() => applyToOpportunity({ opportunityId: posted.id!, coverMessage: "I am available for this session." }));
  expect(applied.error).toBeUndefined();
  const reviewed = await w.clinic.run(() => reviewApplication(applied.id!, "accepted"));
  expect(reviewed.error).toBeUndefined();
  const proposed = (await readStore()).deals!.find((item) => item.applicationId === applied.id)!;
  const accepted = await w.practitioner.run(() => respondToOfferAction(proposed.activeOfferId!, "accepted"));
  expect(accepted.error).toBeUndefined();
  return deal(proposed.id);
}

export function payerOf(w: World, kind: "rental" | "assignment") {
  return kind === "rental" ? w.practitioner : w.clinic;
}

export async function fund(w: World, id: string, outcome: "succeeded" | "failed" = "succeeded", key = `fund:${id}:${outcome}`) {
  const current = await deal(id);
  return payerOf(w, current.kind).run(() =>
    fundDealAction({ dealId: id, amountPaisa: current.quote!.depositPaisa, outcome, idempotencyKey: key }),
  );
}

export async function funded(w: World, kind: "rental" | "assignment" = "rental", date = w.date) {
  const agreed = kind === "rental" ? await agreeRental(w, date) : await agreeAssignment(w, date);
  const result = await fund(w, agreed.id);
  expect(result.error).toBeUndefined();
  return deal(agreed.id);
}

export function recipientOf(w: World, kind: "rental" | "assignment") {
  return kind === "rental" ? w.clinic : w.practitioner;
}

export async function complete(w: World, id: string) {
  const { startDealAction, requestCompletionAction, releaseDealAction } = await import("@/lib/actions/deals");
  const { setClock } = await import("./harness");
  const current = await deal(id);
  await setClock(current.sessionStartAt);
  expect((await payerOf(w, current.kind).run(() => startDealAction(id))).error).toBeUndefined();
  expect((await recipientOf(w, current.kind).run(() => requestCompletionAction(id, "Session completed."))).error).toBeUndefined();
  expect((await payerOf(w, current.kind).run(() => releaseDealAction(id, `release:${id}`))).error).toBeUndefined();
  await setClock(undefined);
  return deal(id);
}
