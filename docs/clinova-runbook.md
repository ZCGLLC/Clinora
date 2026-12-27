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

Without `DATABASE_URL`, the app stores records in `.pglite`. Restarting `next start` keeps those records. The published app uses its own Postgres database.

## Demo roles

- Practitioner demo: sign in at `/login` as `sara.ahmed@clinova.demo` with the configured demonstration password.
- Clinic demo: sign in at `/login` as `owner@dental7.demo` with the configured demonstration password.
- Admin: sign in at `/login` with the administrative account for this deployment. The password is not stored in this runbook.
- `/demo/enter` opens the login form. It does not create a session.

Demo reset is available only to demonstration accounts. Registered accounts are kept when a demonstration account resets the demo.

## Registered accounts

1. Open `/register?role=clinic` or `/register?role=practitioner`.
2. Create the account.
3. Finish onboarding.
4. Sign out and sign back in at `/login`.

Password reset links are not displayed in the app. Email delivery is not configured on this preview.

## Simulated payment and refund

1. Agree identical terms.
2. The payer funds the exact deposit. A failed simulation does not confirm the booking.
3. To cancel after funding, one party requests cancellation. The other party approves or declines. The requester cannot approve.
4. After approval, both payment views should show the deposit returned, payout Rs 0, and fees Rs 0.

## Checks

```bash
npm test
npm run build
```

## Rollback

Redeploy the previous known build. Do not reset a shared demo to undo a code change.

## Publish

This repository publishes the web app through the existing Grok Build publish path. The live app updates from the default branch after that publish is confirmed. A local build identifier is not proof that the public URL changed. Confirm the identifier in the site banner after publish.

## External readiness

Live identity checks, outbound email, and real payment settlement are not configured. Keep money movement simulated until those services and policies are approved.
