# Clinova QA Report V3.3

Local verification of the frontend demonstration. The public preview at https://clinova-app.apps.grok.bot/ was not republished.

## Why the public site is behind

The public app is still an earlier build. Its homepage banner still says “All listings and transactions are illustrative.” The comparison URL that repeats `compare` still returns HTTP 500, and `/dashboard/clinic/payments` returns 404. Version 3.1 is on `main`. The connected messaging, deposit, and fee work is on branch `cursor/clinova-demo-lifecycle-7d35` in open pull request #15, which has not been merged. The published app was not republished after those source changes.

## Build identifier

`npm run build` writes `src/lib/build-id.ts` from the current git commit and the build time. The local production server on port 3030 showed `clinova-cdb6ae8-202612262246` in the banner and footer. The public preview does not show that identifier.

## Commands

- `npm test`: 68 passed
- `npm run typecheck`: passed
- `npm run lint`: passed
- `npm run build`: passed

## Browser results on the local production build

- Homepage comparison with repeated `compare` values loaded and opened the comparison table.
- Clinic calculator default: 3 spaces, Rs 450,000 gross, Rs 22,500 fee, Rs 427,500 net. The clinic PDF repeated those figures.
- Visiting calculator default: 5 assignments, Rs 75,000 gross, Rs 7,500 operating expenses, Rs 3,750 fee, Rs 67,500 before fees, Rs 63,750 after fees.
- Visiting assignment: PKR 25,000 base, deposit Rs 26,250, payout Rs 23,750. The booking stayed awaiting deposit until the clinic funded Rs 26,250. After the demo clock, start, completion, and release, Sara’s available balance was Rs 23,750 and admin earned fees were Rs 2,500.
- Space rental: Rs 16,000 base, deposit Rs 16,800, payout Rs 15,200, fees Rs 1,600. The practitioner funded the deposit. An end time of 21:00 stayed blocked.
- Reviews unlocked only for completed engagements. The first review stayed hidden. The second review reported that both demonstration reviews were published.
- Practitioner and clinic dashboard routes, admin routes, and footer links returned successfully in the route crawl. Messages at 390px stayed within the viewport.

## Remaining limitations

This is still a simulated website demo. Real use needs authenticated server permissions, persistent private messaging, secure documents, professional verification, authoritative scheduling, provider-confirmed funding, reconciliation, refunds, dispute operations, backend timers, and payment-provider and legal review for Pakistan.

Partial dispute settlement was covered by unit tests, not by a second browser walkthrough on the final build. Cancelled-engagement review blocking was not rechecked in the browser because the final store had no cancelled engagement.
