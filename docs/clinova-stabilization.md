# Clinova stabilization: six remaining issues

**Ready for another private demo?** Yes, on this local build. All six issues pass local tests. After local verification, this branch was submitted for publishing to https://clinova-app.apps.grok.bot at the owner's request. The previous public build was `clinova-nogit-202612270747`.

The local source started from commit `d56211f`, the same commit that produced that public build. Earlier QA history remains in `docs/clinova-qa.md`.

## Progress

| Issue | Status | Root cause | Changed files | Tests | Observed result | Evidence |
|---|---|---|---|---|---|---|
| 01 Cancellation after withdrawal | PASS | The button reused one fixed operation key for every cancellation on a booking. The server treated the second request as a repeat of the first and reported success without saving anything. | `src/lib/deals/engine.ts`, `src/lib/deals/types.ts`, `src/lib/actions/deals.ts`, `src/components/dashboard/deal-actions.tsx`, `src/lib/actions/marketplace.ts`, `src/lib/demo/store.ts` | `tests/cancellation.test.ts`; browser `01: rental cancellation B survives reload and stale approval of A fails` | Each request has its own ID. B survives reload and reaches the other party. A stale approval of A is refused. One refund and one slot release. | `browser/01-stale-approval.png`, `vitest.txt` |
| 02 Off-platform payment requests | PASS | The old filter matched a few fixed phrases, stripped Urdu text, and ignored negation. | `src/lib/messages/safety.ts`, `src/components/dashboard/message-inbox.tsx`, `src/lib/actions/marketplace.ts`, `src/lib/actions/deals.ts`, `src/lib/actions/onboarding.ts`, `src/lib/actions/reviews.ts`, `src/lib/deals/engine.ts` | `src/lib/messages/safety.test.ts`, `tests/messaging.test.ts`; browser `02: blocked messages stay unsent for both roles` | All five examples are blocked and all five legitimate messages are delivered. The draft stays in the composer. The recipient sees nothing. | `browser/02-blocked-before-funding.png`, `browser/02-blocked-funded-clinic.png` |
| 03 Dashboard counts | PASS | "Completed engagements 28" counted 28 seeded review-history records, while the bookings page listed only bookings and added every assignment regardless of the filter. | `src/lib/dashboard/counts.ts`, `src/components/dashboard/engagement-list.tsx`, dashboard overview, bookings, assignments, payments, and list pages | `tests/dashboard.test.ts`; browser `03: dashboard cards match destinations with pagination and history` | Every card matches the exact IDs on its destination across pages. The 28 history records are listed and labeled "No payment record". | `browser/03-completed-page-3.png`, `vitest.txt` |
| 04 Actual refunds and payouts | PASS | Released payouts were not recorded as settlements, and several screens showed the projected payout. | `src/lib/money/summary.ts`, `src/lib/deals/engine.ts`, `deal-actions.tsx`, `payments-panel.tsx`, receipt route, analytics, earnings, admin payments | `tests/finance.test.ts`; browser `04: refunded rental shows actual amounts and downloads a matching receipt` | A full refund shows Rs 16,800 returned and Rs 0 held, paid, and earned. Deposit equals refund plus payout plus fees for every settled fixture. | `browser/04-refund-practitioner.png`, `browser/04-receipt-clinic.txt` |
| 05 History and account separation | PASS | Switching roles from a password-signed-in demo account opened a new empty workspace. A failed sign-in dropped the workspace cookie. A store with an unexpected version or record count was silently replaced by a fresh seed. | `src/app/demo/enter/route.ts`, `src/app/demo/restore/route.ts`, `src/lib/demo/store.ts`, `src/lib/auth/session.ts`, `src/lib/auth/actions.ts`, `draft-cache-clear.tsx`, `demo-controls.tsx` | `tests/persistence.test.ts`; browser `05: demo role switch keeps history, clears drafts, and isolates visitors`, `05: authenticated accounts persist through sign-out and restart` | The same workspace and records survive switching, reload, a second tab, sign-out, and restart. Unrelated users and other demo visitors see nothing. | `vitest.txt`, `browser.txt` |
| 06 HTTP 429 and temporary failures | PASS locally | Automatic link prefetching made most requests. The inbox also reloaded the whole page every 15 seconds and on any browser storage change. | `src/components/ui/link.tsx`, `src/lib/network/resilience.ts`, `src/lib/network/operations.ts`, `src/app/api/`, `message-inbox.tsx`, `deal-actions.tsx`, `booking-panel.tsx` | `tests/resilience.test.ts`; browser `06:` cases | The same navigation sequence dropped from 206 requests to 13. Retries are bounded, and lost write replies are checked before any retry. | `requests-before.json`, `browser/requests-after.json`, `browser/06-inbox-429.png` |

Evidence paths are relative to `/opt/cursor/artifacts/clinova-6/`.

## Environments

| Environment | Result |
|---|---|
| Local demo (isolated demo visitors) | PASS. Role switching, draft clearing, second tab, visitor isolation, and expiry message were checked in Chromium. |
| Authenticated test (separate signed-in clinic, practitioner, and unrelated accounts) | PASS. Both booking journeys, cancellations, messaging, refunds, and persistence across a server restart were checked. |
| Hosted verification | NOT RUN. These results come from local runs only. |

## Commands run

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed, 0 warnings |
| `npx vitest run --reporter=verbose` | 184 passed, 0 failed, 0 skipped (21 files) |
| `npm run build` | Passed |
| `npm run test:browser` | 14 passed, 0 failed, 0 skipped |
| `npm run qa:check` | Passed |

Tests use a disposable database, fictional accounts, a frozen clock, and simulated payments.

## Start and verify locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

## Founder walkthrough

**Chair rental**

1. Open the homepage and choose Explore as a Practitioner.
2. Open Dental 7 Aesthetics. Pick Dental Chair Suite A on a future Tuesday or Wednesday, 10:00 to 14:00, add assistant support and equipment, and choose Request booking.
3. Choose Switch Demo Role. Open Booking Requests and choose Accept terms.
4. Switch back to the practitioner. Open Payments, open the transaction, and fund the Rs 16,800 deposit.
5. Choose Request cancellation, then Withdraw cancellation request. Request it again.
6. Switch to the clinic and choose Approve full refund. The page shows Rs 16,800 returned and Rs 0 paid.

**Visiting assignment**

1. As the clinic, open Post an Opportunity and post a session with compensation 25,000 and experience 1.
2. Switch to the practitioner, open that opportunity, and submit an application.
3. Switch to the clinic, open View Applicants, and choose Select and propose terms.
4. Switch to the practitioner, open Messages, and accept the offer.
5. Switch to the clinic and fund the Rs 26,250 deposit.

## Limitations

- The payment filter is rule-based. Indirect hints such as "I'll hand you an envelope" or "Send it to my wallet" can pass. A sentence about patients paying cash at the clinic can be blocked.
- Processing and failed refund states are displayed when recorded. The simulated payment flow itself completes refunds immediately.
- History that an earlier build already replaced cannot be recovered.
- If the host rejects a full page load with 429 before Clinova loads, Clinova cannot show its own message. Confirming the host's rate limit needs the host's logs or settings.

## Next action

Repeat the founder walkthrough on the published site once the update is live.
