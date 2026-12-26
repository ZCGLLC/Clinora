# Clinova Backend Readiness

The current application is a frontend demonstration. The items below are simulated and will need production services before Clinova can operate as a live marketplace.

## Simulated frontend features

| Frontend feature | Current behavior | Production service required |
| --- | --- | --- |
| Login and demo role switching | Demonstration session cookie and seeded accounts | Authentication, password recovery, session management and role enforcement |
| Registration and onboarding | Local demonstration forms and confirmation copy | User management, profile persistence and account lifecycle |
| Clinic and practitioner records | Seeded demonstration store | Durable clinic, practitioner, resource and location records |
| Credential verification | Status labels and upload interfaces | Document storage, reviewer workflow and verification audit |
| Clinic discovery and search | In-memory filtering of demonstration records | Indexed search, availability and saved searches |
| Booking requests | Demonstration store updates shared by both dashboards | Booking management, conflict checks, cancellation rules and audit history |
| Opportunity posting and applications | Demonstration records and lifecycle dates | Opportunity service, application workflow and deadline enforcement |
| Reviews and reputation | Demonstration engagements and publication rules | Review integrity, moderation, publication jobs and immutable published reviews |
| Messaging | Demonstration inbox | Message storage, authorization and abuse controls |
| Notifications | Demonstration notification records | Notification delivery preferences and in-app notification service |
| Earnings calculators | Client-side calculations and PDF export | Optional saved scenarios and financial record history; calculators can remain planning tools |
| Payments | Not implemented | Payment processing, payouts, refunds and commission records |
| Admin preview | Demonstration admin pages | Administrative controls, moderation queues and audit history |
| Privacy | Demonstration notices and no real patient records | Data privacy controls, retention, access logs and consent records |

## Backend requirements

### Authentication
Production sign-in, password recovery, session expiry and protection of dashboard routes.

### User management
Separate practitioner, clinic owner and administrator accounts, with role changes recorded.

### Clinic records
Clinic profiles, rental resources, operating hours, prices, photos and publication state.

### Practitioner records
Professional profiles, specialties, procedures, locations, compensation expectations and public visibility.

### Credential verification
Secure document intake, reviewer decisions and a clear separation between verification status and marketplace reviews.

### Booking management
Availability, operating hours, conflict prevention, request, approval, decline, cancellation and history.

### Opportunity applications
Draft, publish, deadline, application, shortlist, accept, decline, completion and archive.

### Review integrity
Eligibility from completed engagements, one review per party, hidden reviews until both submit or the window ends, and moderation of reported reviews.

### Messaging
Authorized conversations tied to marketplace activity, without exposing private contact details prematurely.

### Notifications
In-app events for bookings, applications, invitations, completed engagements and reviews. External email or SMS only after an explicit product decision.

### Financial records
If Clinova later stores completed commercial activity, those records must be separate from calculator projections.

### Payments
Real charges, refunds and payouts are out of scope until a payment provider and reconciliation process exist.

### Administrative controls
Verification queues, review moderation, listing moderation and audit history.

### Data privacy
No patient records in the marketplace. Public pages must not present demonstration reviews as genuine endorsements.

### Audit history
Record who changed bookings, applications, verification decisions and published reviews.

## Recommendation

The frontend demonstration can proceed to backend design after the remaining untested journeys are completed. Production backend implementation should not start from this report alone until authentication, booking integrity and review publication requirements are agreed.
