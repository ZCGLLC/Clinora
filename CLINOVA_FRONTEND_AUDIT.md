# Clinova Frontend Audit

Version 3.1 frontend demonstration audit. Listings, reviews, bookings and dashboards use fictional demonstration records.

## Route inventory

| Page | URL | Role | Expected behavior | Actual behavior | Defects | Correction | Testing | Remaining dependency |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Homepage | `/` | Public | Featured clinics, professionals and open opportunities | Loads and shows current open listings | Previously could surface expired opportunities through stored `open` status | Public opportunity queries now use the lifecycle status | HTTP 200 and browser review of opportunities | Production catalogue |
| Find Clinics | `/clinics` | Public | Search, filter, save locally, compare up to three clinics | Loads with primary filters and Advanced Filters | Duplicate `compare` query values crashed the page | Canonical comparison parameter, deduplication and redirect | Browser click path and duplicate URL | Server-side saved searches |
| Clinic detail | `/clinics/[slug]` | Public | Profile, reputation, booking request | Existing detail and booking flow retained | Search date is preserved; full preference restoration was only partly retested | Detail links keep date, time, duration, space type and location query values | Route inventory only | Production availability |
| Compare clinics | `/clinics/compare` | Public | Side-by-side comparison, remove, clear | Opens from the Compare action | Missing ids previously produced an empty or brittle table | Missing ids are skipped with a recovery message | Browser comparison journey | None for the demo |
| Find Professionals | `/professionals` | Public | Search and compare professionals | Loads; comparison uses one query parameter | Same duplicate-parameter crash pattern; filter chips showed internal keys | Canonical comparison handling and natural-language chips | Browser comparison journey | Production directory |
| Professional profile | `/professionals/[id]` | Public | Qualifications, reputation and engagement counts | Sara Ahmed shows 7 completed assignments | Comparison previously used a separate hardcoded assignment count | Profile and comparison now use shared engagement metrics | Profile and comparison counts matched in browser | Production engagement records |
| Compare professionals | `/professionals/compare` | Public | Metrics consistent with profiles | Sara Ahmed shows 7 completed engagements and 1 visiting assignment | Hardcoded `completedAssignments` | Shared marketplace metrics | Browser comparison table | None for the demo |
| Find Opportunities | `/opportunities` | Public | Only currently open assignments | Listings after 26 Dec 2026 show future dates and Open status | Expired listings remained visible | Lifecycle filter and demo date refresh | Browser list review | Production clock and posting service |
| Opportunity detail | `/opportunities/[id]` | Public | Requirements and application rules | Missing ids return the not-found page | Applications stayed available after stored status remained open | Apply form is replaced when the lifecycle blocks applications | Missing id returns 404; open detail not fully clicked | Production applications |
| How It Works | `/how-it-works` | Public | Explain the marketplace | Loads | None newly confirmed | None | HTTP 200 | None |
| Earnings Calculator | `/earnings-calculator` | Public | Clinic and practitioner projections and PDF | Page loads | PDF space count, visiting other expenses, employment target | Calculation and report builders updated | Unit tests for the reported figures; PDF download not re-clicked in this pass | None for the demo calculator |
| For Clinics | `/for-clinics` | Public | Clinic marketing page | Loads | None newly confirmed | None | HTTP 200 | None |
| For Practitioners | `/for-practitioners` | Public | Practitioner marketing page | Loads | None newly confirmed | None | HTTP 200 | None |
| Trust and Verification | `/trust` | Public | Explain demonstration verification | Loads | None newly confirmed | None | HTTP 200 | Real credential checks |
| Privacy, Terms, Cookies | `/legal/privacy`, `/legal/terms`, `/legal/cookies` | Public | Legal pages | Load | Contact details remain placeholders | Flagged for owner confirmation | HTTP 200 | Owner-confirmed contact details |
| Login, Get Started, Register | `/login`, `/get-started`, `/register` | Public | Demonstration account entry | Pages load | Full registration journeys were not re-run in the browser | None in this pass | HTTP 200 | Production authentication |
| Forgot and reset password | `/forgot-password`, `/reset-password` | Public | Demonstration recovery | Pages load | Not a production recovery service | None | HTTP 200 | Production authentication |
| Practitioner and clinic onboarding | `/onboarding/practitioner`, `/onboarding/clinic` | Signed-in demo | Multi-step demonstration onboarding | Pages load for direct requests | Browser completion not retested | None | HTTP 200 | Production onboarding |
| Practitioner dashboard | `/dashboard/practitioner` and child routes | Practitioner demo | Overview, bookings, applications, messages, reviews, settings | Unauthenticated requests redirect to login | Overview cards were not links | Overview cards now link to the matching dashboard page | Redirect checked; signed-in dashboard not retested | Production auth and records |
| Clinic dashboard | `/dashboard/clinic` and child routes | Clinic owner demo | Clinics, bookings, opportunities, messages, reviews | Unauthenticated requests redirect to login | Open opportunity count ignored deadlines | Lifecycle status used for open counts | Redirect checked; signed-in dashboard not retested | Production auth and records |
| Admin dashboard | `/dashboard/admin` and child routes | Admin demo | Isolated administrative preview | Protected by session and admin role | Open count previously used stored status | Lifecycle status used | Not signed in during this pass | Production administration |
| Demo enter and reset | `/demo/enter`, `/demo/reset` | Demo | Enter or reset the demonstration | Routes exist | Not re-clicked in this pass | None | Route listed by production build | Demo store |
| Revenue calculator redirect | `/revenue-calculator` | Public | Redirect to clinic calculator | Existing redirect retained | None | None | Build route list | None |
| Missing page | unmatched URLs | Public | Recovery page | Custom not-found page with return links | Previously used the framework default | Added not-found and error pages | HTTP 404 body checked | None |
| Robots and sitemap | `/robots.txt`, `/sitemap.xml` | Public | Keep dashboards out of the index | Both respond | Dashboards were not previously disallowed | Added robots and sitemap | HTTP 200 | Custom domain not configured |

## Feature inventory

- Clinic, professional and opportunity discovery
- Multi-city and neighbourhood filtering for Karachi, Lahore, Islamabad, Peshawar and Quetta
- Clinic and professional comparison
- Demonstration booking requests and clinic responses
- Opportunity posting, applications and invitations
- Practitioner and clinic demonstration dashboards
- Two-sided demonstration reviews and reputation summaries
- Earnings and revenue calculators with PDF export
- Demonstration messaging and notifications
- Registration and onboarding interfaces

## Interaction inventory

Checked in this pass:

- Clinic comparison selection, second selection, Compare action, remove and filtered URL
- Professional comparison selection and Compare action
- Advanced Filters disclosure
- Mobile Filters button at 390px
- Public route responses
- Missing record and missing page recovery
- Dashboard redirect for signed-out visitors

Not fully re-exercised in the browser during this pass: every dashboard tab, booking calendar edge cases, review publication workflow, registration file validation, message send, notification click-through, calculator PDF download, and the full viewport matrix.

## Identified defects

| Severity | Issue | Status |
| --- | --- | --- |
| Critical | Second clinic comparison selection crashed when `compare` was repeated | Corrected |
| Critical | Practitioner comparison used hardcoded assignment counts | Corrected |
| Critical | Expired opportunities remained publicly open | Corrected for public lists and application blocking |
| High | PDF reported one rental space in simple multi-space mode | Corrected in report assumptions |
| High | Visiting report omitted itemized other expenses | Corrected |
| High | Employment insights kept the pre-adjustment appointment target | Corrected to the final whole-appointment target |
| Medium | Filter chips exposed internal parameter names on professional search | Corrected |
| Medium | Response time used plural hours for every value | Corrected where shared hour formatting is used |
| Medium | Dashboard overview cards did not navigate | Corrected on practitioner and clinic overview cards |
| Low | Clinic comparison operating hours used lowercase day names | Corrected |
| Low | Placeholder phone and social links remain | Flagged, not invented |

## Remaining limitations

- Booking, reviews, messaging, verification and dashboards remain demonstration simulations.
- Clinic listing save on search results is still local to the page session.
- Opportunity posting covers the main fields, and does not yet include the full draft, preview, shortlist and completion workflow requested for production-like simulation.
- Saved demonstration searches were not added.
- Contact phone `+92 21 0000 0000` and social links set to `#` need owner confirmation.
- Legacy storage keys still contain the former product name so existing demonstration sessions can be read. Visible branding uses Clinova.
