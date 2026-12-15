# Frontend API integration report

Date: 15 December 2026

## Client

Application HTTP calls go through `api` in `src/services/apiClient.ts`. A second client, `bare`, is used only for refresh, so a refresh request does not attach the expired access token and does not recurse through the refresh interceptor.

The request interceptor sets `Authorization: Bearer <access token>` when a token is in memory, and sets `X-Correlation-Id` when the caller did not set one.

`withCredentials` is false. The browser does not send cookies to the API.

## Token refresh

On HTTP 401 with code `TOKEN_EXPIRED`, the client calls the refresh endpoint once and retries the original request. Staff refresh uses `POST /api/v1/admin/auth/refresh-token`. Customer refresh uses `POST /api/v1/auth/refresh-token`. The body is `{ refreshToken }`.

The replacement session is stored only when the response includes `accessToken`, `refreshToken`, `sessionId`, and `expiresIn`.

`TOKEN_REUSE` and `TOKEN_REVOKED` clear the session. `apiClient.test.ts` covers a single refresh-and-retry and a reused refresh token that ends the session.

This behaviour was tested with a stubbed Axios adapter. It was not tested against the running auth service.

## Errors, paging, filters, and uploads

API failures are converted to `ApiRequestError`. Screens show `formErrorMessage`, or a feature wrapper that also includes field messages.

Lists use server `page` and `size`. Complaint and core banking lists use page size 25, which matches the shared table's page-size options. Filters are sent as query parameters after the user applies them. Audit, complaints, and core banking tests assert the filter parameter on the stubbed request.

File upload is implemented for collateral documents, guarantor documents, and customer documents through the shared client with multipart bodies. Report export downloads a blob from `/api/v1/reports/exports/{id}/download`. Those paths were covered by existing stubbed tests, not by a live upload.

## Production data

No feature screen ships a fixture list for production. Tests are the only place that install `axios-mock-adapter`. If the backend health payload names its provider `mock-core`, the administration and core banking screens show that string because the API returned it.

## Endpoints added in this integration

| Method | Path | Screen |
| --- | --- | --- |
| GET | `/api/v1/complaints` | Staff and customer complaint lists |
| POST | `/api/v1/complaints` | Customer complaint form |
| GET | `/api/v1/complaints/{id}` | Complaint detail |
| POST | `/api/v1/complaints/{id}/activities` | Customer response, and staff comment, assignment, escalation, or resolution |
| GET | `/api/v1/admin/integrations/core-banking/health` | Already used by administration. Also used by core banking home when the user can view integration health. |
| GET | `/api/v1/admin/integrations/core-banking/transactions` | Transaction list |
| GET | `/api/v1/admin/integrations/core-banking/transactions/{id}` | Transaction detail |
| POST | `/api/v1/admin/integrations/core-banking/transactions/{id}/enquiry` | Enquire. The screen does not submit the instruction again. |
| POST | `/api/v1/admin/integrations/core-banking/transactions/{id}/reconcile` | Reconcile after confirmation |
| POST | `/api/v1/admin/integrations/core-banking/disbursements` | Disbursement form. Amount is sent as a decimal string. The idempotency key is generated once per form. |

Money fields on core banking responses are parsed as strings before display.

## Backend endpoints with no frontend call

| Method | Path | Reason |
| --- | --- | --- |
| POST | `/api/v1/repayments/{id}/reversal` | The servicing API can reverse a posted repayment. The frontend never calls it. |
| POST | `/api/v1/admin/integrations/core-banking/repayments` | Loan servicing already posts repayments through `/api/v1/repayments`, which the backend sends to the core adapter. A second form would let an officer post the same money twice. |
| POST | `/api/v1/admin/integrations/core-banking/transactions/{id}/reversal` | This reversal updates the adapter. The servicing reversal also updates the loan ledger. The frontend does not call the adapter reversal directly. |
| Core banking webhook | Server-to-server | Not a browser route. |

The rest of the feature clients already call the auth, customer, KYC, product, application, credit, collateral, approval, offer, servicing, collections, reporting, compliance, audit, and administration controllers. This review did not replay each of those calls against a live server.

## Missing live evidence

`http://127.0.0.1:8080/api/v1/auth/me` did not connect. Pagination, filtering, upload, refresh, and disbursement were not observed on a running API during this review.
