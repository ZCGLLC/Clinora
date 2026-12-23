# Clinova Development Checklist

Track feature completion as the platform is built.

## Phase 1 — Foundation

- [x] Next.js App Router + TypeScript + Tailwind
- [x] Design system tokens and UI primitives
- [x] Brand config (`src/lib/brand.ts`) and logo
- [x] Homepage with hero, search, sections
- [x] Sticky navigation and footer
- [x] Account type selection
- [x] Login / register / forgot password UI

## Phase 2 — Onboarding & data

- [x] Relational schema / Supabase migration
- [x] Demo data store + seed (12 clinics, 20 practitioners, 15 opportunities)
- [x] Demo authentication with cookie sessions
- [x] Practitioner multi-step onboarding
- [x] Clinic multi-step onboarding
- [x] Credential upload metadata (demo-safe)

## Phase 3 — Marketplaces

- [x] Clinic discovery + detail pages
- [x] Professional directory + profiles
- [x] Opportunities marketplace

## Phase 4 — Workflows

- [x] Booking requests / approvals / conflict prevention
- [x] Opportunity applications
- [x] Invitations
- [x] Messaging
- [x] Notifications

## Phase 5 — Dashboards

- [x] Practitioner dashboard
- [x] Clinic owner dashboard
- [x] Administrative dashboard + manual verification
- [x] Rules-based matching engine

## Phase 6 — Quality

- [x] Typecheck / lint / production build
- [x] Automated tests for matching + booking conflicts
- [x] Beginner-friendly README
- [x] Mobile-responsive layouts (header + booking panel)
- [ ] Continuous visual polish as feedback arrives
