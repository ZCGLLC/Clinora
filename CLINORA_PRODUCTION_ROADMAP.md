# Clinora production roadmap

This document plans later phases. Version 3.0 remains a frontend demonstration. It does not add a production database, real payments, real credential verification, or mobile applications.

## Phase 3 — Backend development

- Production database for accounts, clinics, practitioners, bookings, reviews, and audit history
- Authentication and role-based permissions
- Secure storage for private records
- Notification services
- Server-side review eligibility, duplicate prevention, and the 14-day window
- Double-blind publication enforced on the server
- Review integrity and fraud prevention, including rate limits and abuse signals
- Server-side aggregation so unpublished reviews never affect public scores

Demonstration review rules that must move to the server before launch:

- Only participants in a completed engagement may review
- One review per party per engagement
- Cancelled, rejected, pending, and incomplete engagements cannot be reviewed
- No self-review and no review of a clinic the user manages
- Edits allowed only while the window is open and the other party has not submitted
- Published reviews cannot be silently modified
- Reports must not automatically hide legitimate negative feedback

## Phase 4 — Credential verification

- Practitioner qualification uploads
- Clinic establishment documentation
- Professional registration and issuing-institution checks
- Employment history verification
- Assisted document extraction, with human review
- Suspicious document detection
- Procedure-specific credential approval
- Appeals and corrections

Marketplace ratings must remain separate from credential and procedure approval.

## Phase 5 — Marketplace operations

- Real booking management and availability synchronization
- Booking conflict prevention
- Professional applications and messaging
- Payment processing, refunds, and cancellations
- Marketplace commissions
- Review moderation with administrator permissions separate from clinic and practitioner accounts

## Phase 6 — Pilot launch

- Dental 7 Aesthetics pilot
- Selected Karachi clinics
- Selected dental and dermatology practitioners
- Controlled onboarding
- User feedback collection
- Marketplace performance metrics
- Privacy and operational readiness review

## Phase 7 — Mobile applications

- Future iOS and Android applications
- Shared backend services
- Push notifications
- Mobile booking experiences
