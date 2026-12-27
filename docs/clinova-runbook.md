# Clinova runbook

## Local start

```bash
npm install
npm test
npm run typecheck
npm run lint
npm run build
npx next start -p 3055
```

Open `http://127.0.0.1:3055`.

Without `DATABASE_URL`, records stay in `.pglite`. Restarting `next start` keeps those records. `npm run seed` creates the shared demonstration store only when it is missing. It does not reset an existing store.

## Demo roles

- From the homepage or `/login`, choose Explore as a Practitioner or Explore as a Clinic Owner.
- `/demo/enter?role=practitioner` and `/demo/enter?role=clinic` open an isolated fictional workspace. They do not ask for a password.
- Switch Demo Role keeps that workspace. Exit demo returns to the public site.
- A signed-in Clinova account is not switched into a demo persona.
- Admin access requires signing in as `admin@clinova.demo` with the separate `ADMIN_PASSWORD`. Demo entry does not open admin controls.
- The demonstration password is not published here.

## Registered accounts

1. Open `/register?role=clinic` or `/register?role=practitioner`.
2. Create the account.
3. Open the verification link shown to that browser, or open `/local-mail` on localhost.
4. Finish onboarding.
5. Sign out and sign back in at `/login`.

Password reset links are written to local mail capture on a local test server. They are not shown on the public forgot-password page. Outbound email is not configured, so the published site does not capture mail or issue reset links.

## Two-account check

1. Use two browser profiles.
2. Register and verify one clinic owner and one practitioner.
3. Complete both profiles.
4. Exchange a message, agree one booking, and note the transaction ID.
5. Restart `npx next start -p 3055` without resetting data.
6. Sign in again and compare the transaction ID, latest message, and amounts.

## Simulated payment and refund

1. Agree identical terms.
2. The payer funds the exact deposit. A failed simulation does not confirm the booking.
3. To cancel after funding, one party requests cancellation. The other party approves or declines. The requester cannot approve.
4. After approval, both payment views should show the deposit returned, payout Rs 0, and fees Rs 0.

Required demonstration amounts:

- Rental base Rs 16,000, deposit Rs 16,800, clinic payout Rs 15,200.
- Assignment base Rs 25,000, deposit Rs 26,250, practitioner payout Rs 23,750.

## Integrations

| Dependency | Code path | Environment names | Mode now | Missing prerequisite |
|---|---|---|---|---|
| Database | `src/lib/db.ts` | `DATABASE_URL` | Local PGlite when unset | Published hosting needs its own database |
| Sessions | `src/lib/auth/session.ts` | `SESSION_PASSWORD` | Cookie session | None for local use |
| Mail | `/local-mail`, `localMail` | none | Local capture | Outbound mail provider |
| Files | `/private-files/[id]` | none | Private records in the app store | Object storage for production files |
| Verification | Verification Center and admin credentials | none | Manual review plus local extraction | Approved registry or review service |
| AI review | `src/lib/verification/extract.ts` | none | Local adapter only | Approved model, if one is later authorized |
| Payments | deal engine simulation | none | Simulation only | Approved PKR provider and sandbox credentials |
| Refunds and payouts | deal engine | none | Simulated | Same provider approval |
| Jobs | `reconcileDeals` on store read | `CLINOVA_TEST_NOW` for tests | Runs when records are read | Durable worker if hosting requires one |

Live money stays disabled. Simulation is not escrow.

## Checks

```bash
npm test
npm run qa:check
npm run build
```

## Rollback

Redeploy the previous known build. Do not reset a shared demo to undo a code change.

## Publish

This repository publishes through the existing Grok Build publish path. The live app updates from the default branch after that publish is confirmed. A local build identifier is not proof that the public URL changed. Confirm the identifier in the site banner after publish. This run did not publish.

## Founder walkthrough

1. Open the local site and choose Explore as a Clinic Owner.
2. Switch Demo Role and confirm the practitioner dashboard opens without a password prompt.
3. Exit demo, register a real account, and verify it from the local link.
4. Keep live payment off until a provider and policy review are approved.
