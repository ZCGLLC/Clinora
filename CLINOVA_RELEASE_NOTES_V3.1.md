# Clinova Release Notes V3.1

Frontend demonstration update. This release was not published.

## Improvements completed

- Clinic and professional comparison now uses one canonical `compare` parameter.
- Repeated or duplicated comparison identifiers are normalized and deduplicated.
- Comparison and profile pages use the same engagement metrics.
- Public opportunity lists hide listings whose deadline has passed or whose assignment has started.
- Demonstration opportunity dates move forward when a seeded listing becomes stale.
- Clinic and professional search keep primary filters visible and place the remaining filters in Advanced Filters.
- Financial reports itemize visiting expenses and use the final employment appointment target.
- Missing pages and missing comparison records have recovery links.
- Public metadata, robots rules and a sitemap use Clinova branding.

## Bugs resolved

- Clinic comparison crashed after the second selection when the URL repeated `compare`.
- Practitioner comparison showed a hardcoded assignment count that disagreed with the profile.
- Expired demonstration opportunities remained listed as open.
- The clinic PDF assumed one rental space when simple mode used several spaces.
- The visiting specialist report omitted the itemized other-expense line.
- Financial insights continued to cite the unadjusted employment appointment target.

## New components

- Search parameter normalization helpers
- Marketplace clock and metrics helpers
- Opportunity lifecycle helpers
- Advanced Filters disclosure
- Not-found and error pages
- Robots and sitemap routes

## Modified functionality

- Clinic and professional search pages
- Comparison pages
- Opportunity cards and application blocking
- Booking request validation for past dates, duration and duplicate submissions
- Practitioner and clinic dashboard overview links
- Calculator PDF assumptions and expense breakdowns

## Visual improvements

- Comparison tables include completed engagement breakdowns.
- Opportunity cards show status, deadline and a view action.
- Hour counts use singular and plural wording on the updated surfaces.

## Remaining risks

- Signed-in booking, review, messaging and registration journeys were not fully retested in the browser.
- Listing saves on clinic search results remain local to the page.
- Opportunity posting is still a shortened demonstration form.
- Placeholder phone and social links need owner confirmation.
- The published site at `https://clinova-app.apps.grok.bot/` does not include this work until an approved deploy.

## Preview

Run the production build locally:

```bash
npm run build
npm run start
```

Then open the local address printed by the server. Do not treat demonstration bookings, reviews or accounts as production records.
