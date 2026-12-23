# Clinova

Clinova is a business-to-business healthcare marketplace for Pakistan, starting with dentistry and dermatology. It helps independent practitioners find clinical space and visiting assignments, and helps clinics list facilities and find qualified professionals.

This project runs in **demonstration mode by default**, so you can explore the full product without configuring Supabase.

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

Set `CLINORA_DEMO_PASSWORD` in `.env.local` (see `.env.example`), then sign in as:

| Role | Email |
|------|-------|
| Administrator | `admin@clinora.demo` |
| Practitioner | `sara.ahmed@clinora.demo` |
| Clinic owner | `owner@dental7.demo` |

Use the same password you configured in `CLINORA_DEMO_PASSWORD` for each account.

All demonstration data is fictional and clearly labeled. Demonstration mode never accesses production data.

---

## How to test each user role

### Practitioner
1. Visit `/login` and sign in as `sara.ahmed@clinora.demo`.
2. Open the practitioner dashboard.
3. Browse clinics, request a booking, apply to opportunities, and review invitations.

### Clinic owner
1. Sign in as `owner@dental7.demo`.
2. Review booking requests, opportunities, and applicants.

### Administrator
1. Sign in as `admin@clinora.demo`.
2. Review verification queues and approve or request more information.

### New registration
1. Click **Get Started**.
2. Choose practitioner or clinic owner.
3. Complete registration and onboarding.

---

## Configure Supabase (optional)

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local`.
3. Set `CLINORA_DEMO_MODE=false` and your Supabase keys.
4. Run `supabase/migrations/001_clinora_schema.sql` in the SQL editor.
5. Create a private Storage bucket named `credentials`.
6. Enable Email auth (and optionally Google OAuth).

Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.

---

## Create an administrative account securely

In demo mode use `admin@clinora.demo`.

In production, create the Auth user first, then assign the `admin` role with the service role key only. Users cannot self-assign admin privileges.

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

1. Set production env vars with `CLINORA_DEMO_MODE=false`
2. Apply SQL migrations
3. Confirm credentials bucket is private
4. Create first admin securely
5. Run `npm run build` successfully

Do not process real patient information during development.
