# Clinova QA Report

Version 3.1. Testing was performed against the local production build on `http://127.0.0.1:3010`. The published site was not redeployed.

## Coverage counts

| Item | Count | Notes |
| --- | --- | --- |
| App routes discovered | 69 | From the production build route list, including dashboard and demo routes |
| Public and account pages requested | 30 | HTTP status sweep |
| Public and account pages returning the expected status | 30 | Dashboards redirected signed-out visitors to login |
| Browser interactions exercised | Comparison selection, Compare, remove, Advanced Filters, mobile Filters | See browser journey below |
| Automated unit tests executed | 54 | Vitest |
| Passed | 54 | |
| Failed | 0 | |
| Blocked | 0 | |
| Not tested | Full dashboard, booking, review, registration, messaging and PDF download journeys | Listed below |

## Automated checks

| Check | Result |
| --- | --- |
| Unit tests | PASS, 54 tests |
| Typecheck | PASS |
| Lint | PASS |
| Production build | PASS |
| Financial calculation tests | PASS, including visiting expenses 5,000 + 2,500 = 7,500 and employment target 130 |
| Comparison parameter tests | PASS |
| Opportunity lifecycle tests | PASS, including deadline, start, midnight Karachi boundary and demo date refresh |
| Review calculation tests | Existing reputation engine tests passed; the full two-sided publication journey was not re-run in the browser |
| PDF generation unit test | PASS for branding and PDF structure |
| PDF contents compared with calculator UI | NOT TESTED in the browser |

## Browser results

Clinic comparison:

- `/clinics?location=Islamabad,Lahore` loaded.
- Adding the first clinic produced one `compare` parameter.
- Adding the second clinic did not crash.
- Compare opened `/clinics/compare?ids=clinic-19,clinic-18`.
- Removing one clinic left the other.
- The previously failing duplicate URL now redirects to one canonical `compare` value and returns HTTP 200.

Professional comparison:

- Two professionals were selected and compared from the directory.
- Dr. Sara Ahmed showed 7 completed professional engagements on both the comparison table and the profile.
- Dr. Ali Raza showed 22 on both surfaces.
- Response time used `1 hour` and `2 hours`.

Opportunities:

- 26 public listings were Open.
- Dates ran from 28 Dec 2026 to 9 Jan 2027.
- No public listing used the expired 24 Dec 2026 or 25 Dec 2026 example dates.

Mobile:

- At 390px, `/clinics` showed the Filters button and did not overflow horizontally.
- Other requested widths were not measured.

## Financial validation

| Case | Result |
| --- | --- |
| Clinic simple mode with 3 spaces | Report assumptions now use `spaceCount`. Browser PDF download NOT TESTED |
| Visiting specialist: 5 assignments, Rs 15,000, transport Rs 1,000, other Rs 500 | Unit test PASS: gross 75,000, transport 5,000, other 2,500, expenses 7,500, net 67,500, annual 810,000 |
| Employment comparison: salary Rs 700,000 and the stated rental assumptions | Unit test PASS: initial target 128, final target 130, rental time 86 hours 40 minutes, rental expense Rs 260,000 |

## Review integrity

Existing unit tests still cover publication rules, including the counterpart review and the review window. The 14-step browser workflow for submitting, hiding, publishing and refreshing reviews was NOT TESTED in this pass. Demonstration data was not reset after testing because no review or booking was submitted.

## Performance

Lighthouse or an equivalent audit was NOT TESTED. No performance scores are claimed.

## Browser compatibility

Chromium was used for the comparison journey. Firefox and WebKit were NOT TESTED.

## Remaining QA gaps

- Signed-in dashboard click-through
- Booking request, approval, decline and cancellation
- Opportunity application lifecycle from both roles
- Review publication and refresh
- Registration validation
- Calculator PDF download and repeated download
- Accessibility audit and Lighthouse
- Firefox, WebKit, and the full viewport list
