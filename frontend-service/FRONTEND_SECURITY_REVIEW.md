# Frontend security review

Date: 15 December 2026

This review covers the React application. It does not replace a review of the lending API. The API was not running, so none of the controls below were confirmed against live responses.

## Customer data isolation

Customer complaint routes call `/api/v1/complaints` with the customer access token. The screen tells the customer the list is their own record. The frontend does not send another customer id. The backend `ComplaintService` returns a not-found response when a customer asks for a complaint that belongs to someone else. The customer screen test stubs that 404 and shows the error. It does not prove the service behaves that way live.

Staff complaint visibility is also decided by the API, including branch scope. The staff screen renders the error the API returns.

Other customer, loan, and application screens likewise display the API result. The frontend does not keep a second authorisation database.

## Role-based navigation

`visibleStaffNav` removes a module when the user lacks its permission or any of its accepted permissions. Vitest checks that a staff user with no permissions does not see Customers, Users, Roles, Complaints, or Core banking.

Customer navigation does not include staff modules. A customer session that opens `/staff` is redirected to `/customer`.

## Permission-based actions

Route components block the module before the page loads when the permission is missing. Direct URLs covered in Vitest:

- `/staff/customers` without `CUSTOMER_VIEW`
- `/staff/users` without `USER_MANAGE`
- `/staff/complaints` without `COMPLAINT_VIEW` or `COMPLAINT_MANAGE`
- `/staff/core-banking` without integration view, integration operation, system configuration, report view, or loan disburse

Complaint management buttons are hidden unless the staff user has `COMPLAINT_MANAGE`. The API still rejects a manage call from a view-only user.

Disbursement is shown for `LOAN_DISBURSE` or `INTEGRATION_OPERATE`. Enquiry and reconciliation are shown for `INTEGRATION_OPERATE` or `SYSTEM_CONFIGURE`. Transaction history is requested only when the user has `INTEGRATION_VIEW`, `REPORT_VIEW`, or `SYSTEM_CONFIGURE`, matching the read rule on the core banking controller.

These gates are a usability layer. A modified client can still call the API. The API must keep enforcing the same rules.

## Session expiration and token refresh

The access token is kept in memory. The refresh token, principal type, and session id are stored in `sessionStorage` under `mfb.refresh`. Closing the tab clears that storage. Any script that can run in the origin can still read `sessionStorage`.

Refresh follows the backend contract described in the API report. `TOKEN_REUSE` and `TOKEN_REVOKED` clear the session. After an expired refresh, the app opens `/session-expired` and offers the matching sign-in link. Vitest covers that redirect for a staff session.

Sign-out asks for confirmation and then calls the logout function supplied by the auth provider.

## Sensitive data

Configuration values marked sensitive, masked, or named like a secret are replaced with "Hidden" before display. Integration and notification provider keys are included.

Compliance customer risk masks email, phone, BVN, NIN, and tax numbers, and redacts long digit runs in free text.

Complaint subjects, resolutions, and activity notes redact runs of six or more digits before display. Core banking `lastError` does the same. A stubbed transaction error containing `1234567890` is shown as `[redacted]`.

Identity masking is display-only. The API response still arrives in the browser.

Two email mask implementations remain. Profile and user administration use `src/utils/mask.ts`. Compliance uses `src/utils/sensitive.ts`. The visible mask text is not identical.

## Direct URLs

Anonymous access to `/staff/customers` lands on staff sign-in in both Vitest and Playwright. Reloading that page in Playwright still shows staff sign-in.

An unknown path shows "Page not found" in both Vitest and Playwright.

A permission failure on a deep link shows "You do not have access" rather than the module data.

## Security concerns

- Refresh tokens in `sessionStorage` are exposed to any successful script injection on the origin.
- The UI permission checks can be bypassed by calling the API directly. Branch and customer isolation depend on the backend.
- Repayment reversal is absent from the UI, so an officer cannot complete that control from the application. That is an operational gap, not an open privilege.
- Core banking disbursement submits a real instruction once the API is available. The form requires confirmation and keeps one idempotency key for the attempt. It has not been exercised against the live adapter.
- The production bundle is large and is not code-split. That does not by itself expose data, and it does increase the amount of application code delivered to every browser.
