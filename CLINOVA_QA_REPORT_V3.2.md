# Clinova QA Report V3.2

Local verification only. The public preview at https://clinova-app.apps.grok.bot/ was not republished.

## Commands

- `npm test`: 67 passed
- `npm run typecheck`: passed
- `npm run lint`: passed with one unused-parameter warning on the opportunity status helper
- `npm run build`: passed

## Lifecycle proofs covered by unit tests

- PKR 25,000 assignment: deposit 26,250, payout 23,750, fees 2,500
- PKR 16,000 rental: deposit 16,800, payout 15,200, fees 1,600
- Start before funding fails
- Repeat funding with the same key does not create a second successful payment
- Underpayment and failed payment leave the agreement awaiting deposit
- Withdrawal before funding creates no ledger entry
- Closing-time rental ending at 21:00 cannot be accepted
- Partial dispute: refund 15,750, payout 9,500, fees 1,000
- Clinic baseline: 3 spaces, PKR 450,000 gross, PKR 22,500 fee, PKR 427,500 net
- Visiting baseline with the 5% recipient fee: PKR 63,750 after the PKR 3,750 fee

## Browser checks

Local production server on port 3020:

- Homepage banner shows the demo-only notice and build `clinova-demo-3.2`.
- Practitioner messages can send a normal price and time, and a phone number produces an edit warning.
- `opp-ineligible` blocks Dr. Sara Ahmed for the four-year minimum.
- `opp-1` shows View application for the existing application.
- Clinic selected Sara, countered to Rs 25,000, and the offer showed deposit Rs 26,250 and payout Rs 23,750.
- Sara accepted. The engagement stayed awaiting deposit and was not confirmed.
- The clinic funded Rs 26,250. Status became funded and confirmed, and held balance became Rs 26,250.
- Comparison URL with repeated `compare` values redirected to one canonical value and returned 200.
- Mobile homepage at 390px kept the three paths usable.

Screenshots: `/opt/cursor/artifacts/v34/` and `/opt/cursor/artifacts/v36/`.

## Remaining limitations

This is still a demonstration. Real use still needs authenticated server-side permissions, persistent private messaging, secure document handling, professional verification, authoritative scheduling, provider-confirmed funding, reconciliation, refunds, dispute operations, backend timers, and payment-provider and legal review for Pakistan.
