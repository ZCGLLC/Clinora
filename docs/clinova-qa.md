# Clinova QA

Local build under test: `clinova-b6ebf58-202612270321` on `http://127.0.0.1:3055`.
Public preview checked separately: `https://clinova-app.apps.grok.bot` still served `clinova-nogit-202612270245` when this file was written. Local results are not public-build results.

Status values: PASS, FAIL, BLOCKED, NOT RUN.

## Reported defects

| Issue | Role | Expected | Observed locally | Status | Evidence |
|---|---|---|---|---|---|
| One party could confirm a mutually agreed cancellation | Practitioner and clinic | Requester cannot approve. Other party approves or declines. Deposit stays held while pending. | Engine test rejects self-approval and refunds only after the other party approves. Browser click-through of the new buttons was not completed in this pass. | PASS for engine, NOT RUN for browser | `src/lib/deals/engine.test.ts` |
| Full refund still showed payout and fees | Both parties | Both lists and receipts show the deposit returned, payout Rs 0, fees Rs 0 | Receipt and payment list code now use settlement amounts. Browser receipt download after a two-party refund was not completed. | NOT RUN in browser | receipt route and payments panel |
| Cash and Roman Urdu payment requests were delivered | Both parties | Block, no Send anyway, keep draft, offer Edit message and Make an offer | Cash and Roman Urdu drafts were blocked in the practitioner inbox. Send stayed disabled. “Do not pay cash outside Clinova.” stayed allowed. | PASS | `/opt/cursor/artifacts/cash-request-blocked.png` |
| Clinic awaiting deposit ignored assignment holds | Clinic | Reserved assignment awaiting Rs 26,250 increments Awaiting deposit | Overview now counts deals in `awaiting_deposit` and `funding_pending`. A controlled posting-to-funding browser run was not repeated here. | NOT RUN in browser | `src/lib/dashboard/counts.ts` |
| Upcoming assignments counted open postings | Clinic | Open postings and upcoming funded assignments are separate | Overview now has separate Open postings, Upcoming rentals, and Upcoming assignments cards. | NOT RUN in browser | clinic overview |
| Registered accounts were demo accounts and demo reset wiped them | Clinic and practitioner | Two accounts register, verify, sign in, and survive restart without demo-role switch | Two new accounts registered, verified through local email capture, signed in, and the clinic account signed in again after the local server restart. | PASS for account persistence | browser run on port 3055 |
| Email verification and password reset | Both | Single-use local capture links | Verification link activated the account. Password reset request UI was updated; a full reset click-through was not run. | PASS for verification, NOT RUN for reset | `/verify-email` |

## Acceptance suite

| Case | Status | Notes |
|---|---|---|
| Two new accounts, separate browsers, refresh, sign-in, server restart | PASS | Onboarding, evidence upload, admin correction, and third-account isolation were not completed. |
| Practitioner rental lifecycle for Chair Suite A | NOT RUN | Not re-executed on this build. |
| Clinic assignment negotiation and invitation | NOT RUN | Not re-executed on this build. |
| Ledger proof for two held deposits | NOT RUN | |
| Cancellation and dispute branches | PASS engine only | Self-approval rejected in unit test. Browser refund views not rechecked. |
| Timers and races | NOT RUN | |
| Message examples in both directions | PASS one direction | Practitioner inbox blocked the cash and Roman Urdu examples. Clinic-to-practitioner direction was not run. |
| Whole-site route and control sweep | NOT RUN | |
| Calculator fixtures and PDF page inspection | NOT RUN | Previous 4.2 calculator checks are not evidence for this build. |
| Chromium desktop | PASS for the cases above | |
| WebKit and Firefox | NOT RUN | Browsers were not available in this pass. |
| 360, 390, 768, 1024, 1440 | NOT RUN | |

## Commands already run

- `npm test`: 81 passed
- `npm run typecheck`: passed
- `npm run lint`: passed
- `npm run build`: passed
