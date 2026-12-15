# Frontend end-to-end test report

Date: 15 December 2026

No lending API was listening on `127.0.0.1:8080`. Business workflows were not executed against a running backend. Screen tests below stub HTTP with `axios-mock-adapter`. A passing stub does not show that the workflow succeeds in the bank.

## Commands

| Command | Result |
| --- | --- |
| `npm install` | Completed. 256 packages, 0 vulnerabilities. |
| `npm run lint` | Exit 0. Existing React Compiler warnings remain. No lint errors. |
| `npm run typecheck` | Exit 0. |
| `npm run test` | Exit 0. 42 files, 206 tests. |
| `npm run build` | Exit 0. Vite emitted `dist/`. |
| `npm run test:e2e` | Exit 0. 6 Playwright tests. |

One full Vitest run, while the machine was also busy, timed out 7 screen tests at the default 5 second limit. Those same 7 files passed when run again (49 tests). `vite.config.ts` now sets `testTimeout` to 20 seconds. The following full run passed all 206 tests.

## Playwright

| Test | Result |
| --- | --- |
| Unknown address shows "Page not found" | Passed |
| `/staff/customers` without a session shows staff sign-in, including after reload | Passed |
| Staff sign-in form is usable at desktop, tablet, and mobile widths | Passed |
| Staff sign-in requires a password before calling the API | Passed |

Playwright does not sign in, and it does not walk a loan from registration to closure.

## Workflows

| Workflow | What was verified | What was not verified |
| --- | --- | --- |
| A. Individual registration through closure | Customer, origination, offer, servicing, and closure screens exist and have Vitest coverage with stubbed HTTP. | No live customer was registered and no live loan was closed. |
| B. SME onboarding through closure | SME onboarding and servicing screens exist and have Vitest coverage with stubbed HTTP. | No live SME file was completed. |
| C. Secured loan through collateral release | Collateral registration, allocation, and release screens call the collateral API in stubbed tests. | No live collateral was registered or released. |
| D. Unsecured loan through disbursement | Origination and the new disbursement screen exist. The disbursement test confirms the instruction once and posts `applicationId`, `amount`, and one idempotency key to `/api/v1/admin/integrations/core-banking/disbursements`. | No live application was disbursed. |
| E. Automated credit assessment and approval | Credit and approval screens call their APIs in stubbed tests. | No live automated decision was observed. |
| F. Manual credit assessment and multi-level approval | Analyst decision, approval queue, and matrix screens exist with stubbed tests. | No live multi-level approval was observed. |
| G. Repayment and early settlement | Servicing tests cover repayment, settlement quote, and closure with stubbed HTTP. | No live repayment or settlement was posted. Reversal has no screen. |
| H. Overdue collection and restructuring | Collections tests cover case reads, forbidden records, and restructuring actions with stubbed HTTP. | No live overdue case was worked. |
| I. Compliance review and audit tracking | Compliance and audit tests cover case reads, a forbidden case, and audit search with stubbed HTTP. Complaints list, customer submit, and a not-found complaint are covered with stubbed HTTP. | No live case or audit event was reviewed. |
| J. Management dashboard and report export | Reporting tests cover portfolio figures, filters, a failed report, and an export download with stubbed HTTP. | No live dashboard or file export was downloaded from the API. |

## Failed tests

The final `npm run test` and `npm run test:e2e` runs had no failed tests.

The intermediate full Vitest run failed these tests on timeout only:

- `approvals.screens.test.tsx` — lists the approvals assigned by the service
- `audit.screens.test.tsx` — searches financial actions with the audit service filters
- `complaints.screens.test.tsx` — lists complaints returned by the service and filters by status
- `creditAssessment.test.tsx` — lists an assigned assessment with the service decision
- `offers.screens.test.tsx` — lists only the offers returned for the signed-in customer
- `servicing.screens.test.tsx` — filters active and closed accounts through the list request
- `reporting.screens.test.tsx` — shows management figures from the reports and leaves customer counts blank

Each passed on the rerun. The final full suite passed after the timeout was raised.
