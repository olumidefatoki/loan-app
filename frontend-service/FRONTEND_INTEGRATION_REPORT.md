# Frontend integration report

Date: 15 December 2026

The lending frontend is one React application. Staff and customer routes are registered in `src/app/routeTable.tsx` and rendered by `src/app/routes.tsx`. Feature screens call the shared Axios client in `src/services/apiClient.ts`.

## Completed modules

| Module | Staff entry | Live API |
| --- | --- | --- |
| Authentication | `/staff/login`, `/customer/login` | Yes |
| Customer management | `/staff/customers` | Yes |
| KYC | `/staff/kyc` | Yes |
| Loan products | `/staff/loan-products` | Yes |
| Loan origination | `/staff/applications`, `/customer/applications` | Yes |
| Credit assessment | `/staff/credit` | Yes |
| Collateral | `/staff/collateral` | Yes |
| Loan approvals | `/staff/approvals` | Yes |
| Loan offers | `/staff/offers`, `/customer/offers` | Yes |
| Core banking | `/staff/core-banking` | Yes, for health, transactions, enquiry, reconciliation, and disbursement |
| Loan servicing | `/staff/loans`, `/customer/loans` | Yes |
| Collections | `/staff/collections` | Yes |
| Reporting | `/staff/reports` | Yes |
| Compliance | `/staff/compliance` | Yes |
| Audit | `/staff/audit` | Yes |
| Administration | `/staff/administration` | Yes |
| Complaints | `/staff/complaints`, `/customer/complaints` | Yes |

Core banking and complaints previously rendered a placeholder that said the module was not connected. Those placeholders are removed. The screens now call the lending API. Vitest covers them with `axios-mock-adapter`. A live backend was not running on port 8080 during this review, so those screens have not been observed against a running service.

## Shared components

`FactList` now has one implementation in `src/components/data/FactList.tsx`. Feature folders re-export it.

`QueryState` now has one implementation in `src/components/feedback/QueryState.tsx`. Feature folders keep a thin wrapper where the default error title or field-error text differs. Collateral still uses its field-error text. Loan origination still appends field messages. The loading and error layout is shared.

Tables use `DataTable`. Page titles and breadcrumbs use `PageHeader`. Status values use `StatusChip`. Money display uses `formatMoney`, which keeps the server decimal as a string. Dates use the servicing `formatDate` and `formatWhen` helpers, including from collections, reporting, audit, complaints, and core banking.

Two email mask helpers remain: `src/utils/mask.ts` and `src/utils/sensitive.ts`. They format the hidden part differently. They were left in place because call sites depend on the current text.

## Routing

Sibling paths were checked by `src/app/routes.test.tsx`. No parent route registers the same path twice. Staff and customer trees both use names such as `applications`, `loans`, `offers`, and `complaints`. Those names sit under `/staff` and `/customer`, so they are different routes.

Navigation comes from `src/config/navigation.ts`. Staff items are hidden unless the signed-in permissions match. Customer navigation includes applications, loans, offers, complaints, and profile.

Breadcrumbs are passed into `PageHeader` on the feature screens that were inspected, including the new complaint and core banking pages.

Protected routes use `RequireAuth`. A customer who opens a staff URL is sent to the customer home. An anonymous visitor who opens a staff URL is sent to staff sign-in. That redirect survives a browser reload in Playwright.

Role and permission gates use the feature `Require*Access` components. Opening `/staff/complaints` or `/staff/core-banking` without the relevant permission shows "You do not have access".

An unknown URL renders `NotFoundPage`.

Direct refresh depends on the host returning `index.html` for client routes. The Vite dev server does that. Playwright reloaded `/staff/customers` and the sign-in page was still shown. A static host that does not rewrite unknown paths to `index.html` will fail before React starts.

## Responsiveness

Playwright checked the staff sign-in form at 1280×800, 768×1024, and 390×844. The email field, password field, and sign-in button were visible and could be filled at each size.

Tables, dashboards, and dialogs were not walked in the browser with live data. The shared table stretches to the container width. Page actions stack vertically on narrow screens. Dialogs use the full width up to the Material UI `xs` maximum.

## Outstanding integration defects

- `POST /api/v1/repayments/{id}/reversal` has no screen. Loan servicing can record a repayment. It cannot start a reversal.
- `POST /api/v1/admin/integrations/core-banking/repayments` and `POST /api/v1/admin/integrations/core-banking/transactions/{id}/reversal` have no screen. Repayment posting stays on loan servicing so the same money is not submitted from two places. The core reversal endpoint would update the adapter without the servicing ledger, so it was not added.
- The production bundle is one JavaScript file of about 2.7 MB (about 765 KB gzipped). Vite warns that the chunk exceeds 500 KB.
- Oxlint exits successfully and still reports existing React Compiler warnings in origination, customers, collateral, collections, approvals, and administration. None of those warnings are errors.
