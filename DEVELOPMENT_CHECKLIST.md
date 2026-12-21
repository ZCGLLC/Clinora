# Clinora Development Checklist

Track feature completion as the platform is built.

## Phase 1 — Foundation

- [x] Next.js App Router + TypeScript + Tailwind
- [x] Design system tokens and UI primitives
- [x] Brand config (`src/lib/brand.ts`) and logo
- [x] Homepage with hero, search, sections
- [x] Sticky navigation and footer
- [ ] Account type selection
- [ ] Login / register / forgot password UI

## Phase 2 — Onboarding & data

- [x] Relational schema / Supabase migration
- [x] Demo data store + seed (12 clinics, 20 practitioners, 15 opportunities)
- [x] Demo authentication with cookie sessions
- [ ] Practitioner multi-step onboarding
- [ ] Clinic multi-step onboarding
- [ ] Credential upload metadata (demo-safe)

## Phase 3 — Marketplaces

- [ ] Clinic discovery + detail pages
- [ ] Professional directory + profiles
- [ ] Opportunities marketplace

## Phase 4 — Workflows

- [ ] Booking requests / approvals / conflict prevention
- [ ] Opportunity applications
- [ ] Invitations
- [ ] Messaging
- [ ] Notifications

## Phase 5 — Dashboards

- [ ] Practitioner dashboard
- [ ] Clinic owner dashboard
- [ ] Administrative dashboard + manual verification
- [x] Rules-based matching engine

## Phase 6 — Quality

- [ ] Typecheck / lint / production build
- [ ] Automated tests for matching + booking conflicts
- [ ] Mobile / accessibility polish
- [ ] Beginner-friendly README
- [ ] Visual QA desktop + mobile
