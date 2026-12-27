# Clinova

Clinova is a business-to-business healthcare marketplace for Pakistan, starting with dentistry and dermatology. It helps independent practitioners find clinical space and visiting assignments, and helps clinics list facilities and find qualified professionals.

This project runs in **demonstration mode by default**. Sign-in uses each account's password. Supabase keys are not used for authentication.

---

## How to open the application

1. Open a terminal in this project folder.
2. Install dependencies (only needed once):

```bash
npm install
```

3. Start the development server:

```bash
npm run dev
```

4. Open your browser to:

**http://localhost:3000**

You should see the Clinova homepage. A dark banner at the top confirms demonstration mode is active.

### Stop the application

In the same terminal, press `Ctrl + C`.

---

## Demonstration accounts

Set `CLINOVA_DEMO_PASSWORD` in `.env.local` (see `.env.example`), then sign in as:

| Role | Email |
|------|-------|
| Practitioner | `sara.ahmed@clinova.demo` |
| Clinic owner | `owner@dental7.demo` |

Use the password you configured in `CLINOVA_DEMO_PASSWORD` for those sample accounts.

All demonstration data is fictional and clearly labeled. Demonstration mode never accesses production data.

---

## How to test each user role

### Practitioner
1. Visit `/login` and sign in as `sara.ahmed@clinova.demo`.
2. Open the practitioner dashboard.
3. Browse clinics, request a booking, apply to opportunities, and review invitations.

### Clinic owner
1. Sign in as `owner@dental7.demo`.
2. Review booking requests, opportunities, and applicants.

### Administrator
1. Set `ADMIN_PASSWORD` (12 to 72 characters, different from `CLINOVA_DEMO_PASSWORD`) and sign in as `admin@clinova.demo`.
2. Review verification queues and approve or request more information.

### New registration
1. Click **Get Started**.
2. Choose practitioner or clinic owner.
3. Complete registration and onboarding.

---

## Sign-in

Login and registration check the password stored for each account. Setting `CLINOVA_DEMO_MODE=false` does not switch sign-in to Supabase. Supabase environment variables are unused for authentication.

---

## Create an administrative account securely

Administrator sign-in uses `ADMIN_PASSWORD`. It is off when that value is unset or matches the demonstration password. Users cannot self-assign admin privileges.

---

## Change the brand name

Edit `src/lib/brand.ts` for name, tagline, contact, currency and timezone. Colors are in `src/app/globals.css`.

---

## Commands

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm test
```

---

## External integrations required later

- Real email verification / password reset emails → Supabase Auth email provider
- Google sign-in → Supabase Google OAuth credentials
- Private credential storage → Supabase Storage private bucket
- Production database → apply migrations
- AI document extraction → future; V1 uses manual review

## Deploy checklist

1. Set `SESSION_PASSWORD` and the demonstration password only when sample accounts should sign in
2. Create the first administrative account with its own password
3. Run `npm run build` successfully

Do not process real patient information during development.
