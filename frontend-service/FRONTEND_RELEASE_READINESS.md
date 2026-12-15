# Frontend release readiness

Date: 15 December 2026

## Decision

The frontend build is green. It is not ready to be treated as a proven production lending channel.

The application compiles, lints without errors, and its unit tests pass. The business journeys from registration through closure, disbursement, collection, compliance, and report export were not run against a live API. Port 8080 was closed during this review. Stubbed HTTP tests do not establish that those journeys work.

## Quality results

| Check | Result |
| --- | --- |
| `npm install` | Passed |
| `npm run lint` | Passed, with existing React Compiler warnings |
| `npm run typecheck` | Passed |
| `npm run test` | Passed, 206 tests |
| `npm run build` | Passed |
| `npm run test:e2e` | Passed, 6 browser tests for sign-in, reload, unknown routes, and three viewport widths |

## Ready

- One route table for staff and customer modules.
- Shared API client, bearer header, and refresh behaviour covered by unit tests.
- Permission gates and the not-found page covered by unit tests and Playwright.
- Complaints and core banking call their live endpoints instead of a placeholder.
- Shared fact list and query-state layout.
- No production screen was found that renders a built-in sample portfolio.

## Not ready

- Workflows A through J have no live evidence. See `FRONTEND_E2E_TEST_REPORT.md`.
- `POST /api/v1/repayments/{id}/reversal` has no screen.
- Browser checks did not cover tables, dashboards, or dialogs with real data at tablet and mobile sizes.
- The production JavaScript bundle is about 2.7 MB before gzip.
- A static host must rewrite deep links to `index.html`. That was confirmed only on the Vite dev server.
- Refresh tokens remain in `sessionStorage`.
- Two email masking helpers still disagree on formatting.

## Release conditions

Before a production release, run the ten business workflows against the deployed API with staff and customer accounts, including a forbidden direct URL for another customer's complaint, a token refresh, a session expiry, a disbursement that stays idempotent after a timeout, a repayment, an early settlement, a collections restructure, a compliance case, and a report export. Confirm the host serves the React app for a refreshed deep link. Review the bundle size if the first load time matters for branch networks.

The backend was not changed in this work.
