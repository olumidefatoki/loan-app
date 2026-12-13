# MFB Digital Lending Platform — Step-by-step usage guide

This guide walks you through running the platform locally, signing in as a customer or staff user, and completing the main lending workflows end to end. It is written for developers integrating React or Flutter clients, and for operators exercising the API with Swagger or Postman.

For the full contract, import [`docs/api/openapi.json`](api/openapi.json). For auth detail, see [`docs/api/authentication.md`](api/authentication.md). For production deploy steps, see [`docs/operations/deployment-runbook.md`](operations/deployment-runbook.md).

---

## 1. What you need

| Requirement | Notes |
| --- | --- |
| JDK 21 | Enforced by the Maven build |
| Maven 3.9+ | `mvn spring-boot:run`, tests, packaging |
| Docker | PostgreSQL, Redis, and RabbitMQ via Compose |
| HTTP client | Swagger UI, Postman, curl, or a generated client |

Default local base URL: `http://localhost:8080`

---

## 2. Start the platform locally

### Step 1 — Configure the environment

```bash
cd loan-backend-service
cp .env.example .env
```

The example values match the disposable Docker Compose accounts. Do not reuse them outside a developer machine.

### Step 2 — Start infrastructure

```bash
docker compose up -d
```

This starts PostgreSQL, Redis, and RabbitMQ. RabbitMQ management UI: `http://localhost:15672` (guest / guest).

### Step 3 — Run the application

```bash
mvn spring-boot:run
```

The `local` profile is active by default. It reads `.env` from the working directory and enables API docs.

Optional: run infrastructure and the app image together:

```bash
docker compose --profile app up --build
```

### Step 4 — Confirm the service is up

```bash
curl http://localhost:8080/actuator/health/liveness
curl http://localhost:8080/api/v1/system/version
```

Readiness (database, Redis, RabbitMQ):

```bash
curl http://localhost:8080/actuator/health/readiness
```

### Step 5 — Open the interactive API docs

On `local` and `development` only:

| Resource | URL |
| --- | --- |
| Swagger UI | `http://localhost:8080/swagger-ui/index.html` |
| OpenAPI JSON | `http://localhost:8080/v3/api-docs/v1` |

Or import the committed contract into Postman: **Import → OpenAPI 3** → [`docs/api/openapi.json`](api/openapi.json).

---

## 3. Conventions every caller must follow

| Concern | Rule |
| --- | --- |
| Auth | Send `Authorization: Bearer <accessToken>` on protected routes |
| Refresh | Send the refresh token in the JSON body, never as a cookie |
| Channel | On customer create, profile save, and application create, send `X-Client-Channel: WEB` or `MOBILE` |
| Correlation | Send `X-Correlation-Id` to keep a trace; the response returns the id that was used |
| Creates | Successful creates return **201** |
| Async work | Pending work returns **202** (for example report exports and core banking submissions) |
| Money | JSON numbers for amounts; currency is a separate string field |
| Errors | Body has `success: false`, `code`, `message`, and often `errors` / `path` |

Access tokens last **15 minutes**. Refresh once on `401 TOKEN_EXPIRED`, then retry the call once. On `TOKEN_REUSE` or `TOKEN_REVOKED`, clear the session and require sign-in again.

---

## 4. Bootstrap staff access (first administrator)

Local Compose seeds a bootstrap administrator when the email does not already exist. From `.env.example`:

| Field | Example value |
| --- | --- |
| Email | `admin@mfb.local` |
| Password | `Str0ng-Passw0rd!` |
| Phone | `+2348000000001` |
| MFA secret | `JBSWY3DPEHPK3PXP` (load into an authenticator app for TOTP) |

### Step 1 — Staff login

```http
POST /api/v1/admin/auth/login
Content-Type: application/json

{
  "identifier": "admin@mfb.local",
  "password": "Str0ng-Passw0rd!"
}
```

### Step 2 — Complete MFA when required

If the response has `mfaRequired: true`, tokens are omitted. Submit the MFA challenge:

```http
POST /api/v1/admin/auth/mfa/verify
Content-Type: application/json

{
  "mfaToken": "<mfaToken from login>",
  "code": "<6-digit authenticator code>"
}
```

Store the returned `accessToken` and `refreshToken`. Privileged roles without an enrolled authenticator receive `403 MFA_ENROLLMENT_REQUIRED`.

### Step 3 — Confirm identity

```http
GET /api/v1/auth/me
Authorization: Bearer <accessToken>
```

Staff and customers share this profile path.

### Step 4 — Refresh and logout

- Refresh: `POST /api/v1/admin/auth/refresh-token` with `{ "refreshToken": "..." }`
- Logout: `POST /api/v1/admin/auth/logout` with the bearer token

---

## 5. Platform setup (staff / administrator)

Run these once (or whenever configuration changes) before customers can complete a full loan journey. The bootstrap admin needs the matching permissions (`USER_MANAGE`, `SYSTEM_CONFIGURE`, `LOAN_PRODUCT_MANAGE`, `LOAN_PRODUCT_APPROVE`, and so on).

### 5.1 Create branches

```http
POST /api/v1/admin/branches
Authorization: Bearer <staffToken>
```

Assign staff to branches when you create or update users (`user_branches`). Customer and loan visibility is limited by branch assignment where the API enforces it.

### 5.2 Create roles, permissions, and staff users

1. List or create permissions: `GET` / `POST /api/v1/admin/permissions`
2. Create roles and bind permissions: `POST /api/v1/admin/roles`
3. Create staff accounts: `POST /api/v1/admin/users`
4. Assign roles: `POST /api/v1/admin/users/{id}/roles`

Typical operating roles include originator, credit analyst, approver, disbursement officer, collections officer, and compliance reviewer. Keep maker and checker as different people for product approval, journal approval, and sensitive configuration.

### 5.3 Configure business calendars (optional but recommended)

```http
POST /api/v1/admin/business-calendars
POST /api/v1/admin/business-calendars/{id}/holidays
```

Schedules and due dates respect calendar holidays where configured.

### 5.4 Publish a loan product

Product lifecycle is draft → submit → approve → activate. Approval must be a **different** administrator from the submitter.

| Step | Request |
| --- | --- |
| Create draft | `POST /api/v1/admin/loan-products` → **201** |
| Edit draft | `PUT /api/v1/admin/loan-products/{id}` |
| Submit | `POST /api/v1/admin/loan-products/{id}/submit` |
| Approve (second officer) | `POST /api/v1/admin/loan-products/{id}/approve` |
| Activate | `POST /api/v1/admin/loan-products/{id}/activate` |

Customers and originators listing products see **active** products only (`GET /api/v1/loan-products`). Officers with `LOAN_PRODUCT_VIEW` see every status.

Suspend or deactivate later with:

- `POST /api/v1/admin/loan-products/{id}/suspend`
- `POST /api/v1/admin/loan-products/{id}/deactivate`

### 5.5 Approval matrices and credit scoring (optional)

Before credit and approval workflows run in production shape:

- Approval matrices: `POST /api/v1/admin/approval-matrices` → update → `.../activate`
- Scoring models and rules: under `/api/v1/admin/credit-scoring/**`
- Loan agreement templates: `/api/v1/admin/loan-agreement-templates`

### 5.6 Notification templates (optional)

Manage templates at `/api/v1/admin/notification-templates`. Customers manage their own preferences at `/api/v1/customers/me/notification-preferences`.

---

## 6. Customer journey

### 6.1 Register

```http
POST /api/v1/auth/register
Content-Type: application/json
X-Client-Channel: WEB

{
  "customerType": "INDIVIDUAL",
  "fullName": "Ada Okonkwo",
  "email": "ada.okonkwo@example.com",
  "phoneNumber": "+2348012345678",
  "password": "Example-Passw0rd!"
}
```

Rules:

- `customerType` is `INDIVIDUAL` or `SME`
- Phone is E.164 (for example `+2348012345678`)
- Password is 12–128 characters with upper, lower, digit, and symbol; it must not contain the email local-part or the phone number

Response includes `userId`, `status: PENDING_VERIFICATION`, and `verificationRequired` for email and phone.

### 6.2 Verify email and phone

```http
POST /api/v1/auth/verify-otp
Content-Type: application/json

{
  "identifier": "ada.okonkwo@example.com",
  "purpose": "EMAIL_VERIFICATION",
  "code": "123456"
}
```

Repeat with `purpose: "PHONE_VERIFICATION"` for the phone. Login returns `ACCOUNT_NOT_VERIFIED` until both succeed. OTP codes are 6 digits and last 5 minutes.

### 6.3 Sign in

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "identifier": "ada.okonkwo@example.com",
  "password": "Example-Passw0rd!"
}
```

Identifier may be email or phone. Five failed passwords lock the account for 15 minutes (`423 ACCOUNT_LOCKED`).

Store:

- Access token → `Authorization: Bearer ...`
- Refresh token → secure store; refresh via `POST /api/v1/auth/refresh-token`

### 6.4 Complete the customer profile and KYC

1. Get or create the customer record:
   - Self: `GET /api/v1/customers/me`
   - Staff onboarding: `POST /api/v1/customers` (needs `CUSTOMER_CREATE`)
2. Save profile data:
   - Individual: `POST /api/v1/customers/{id}/individual-profile`
   - SME: `POST /api/v1/customers/{id}/sme-profile`
3. For SME, add directors / beneficial owners as required:
   - `POST /api/v1/customers/{id}/directors`
   - `POST /api/v1/customers/{id}/beneficial-owners`
4. Upload identity and supporting documents:
   - `POST /api/v1/customers/{id}/documents` (multipart)
5. Verify bank accounts when needed:
   - `POST /api/v1/customers/{id}/accounts/verify`
6. Run KYC and screening:
   - `POST /api/v1/customers/{id}/kyc`
   - Review: `GET /api/v1/customers/{id}/kyc` and `GET /api/v1/customers/{id}/screening`

Sensitive identifiers (BVN, NIN, TIN, account numbers) are encrypted at rest. API responses return masked values. Document bytes stay in private storage; the database keeps metadata and checksums.

### 6.5 Browse products and start an application

1. List active products: `GET /api/v1/loan-products`
2. Optional calculator config: `GET /api/v1/loan-products/{id}/calculator-config`
3. Start a draft: `POST /api/v1/loan-applications` → **201**
4. Update the draft: `PUT /api/v1/loan-applications/{id}`
5. Upload supporting documents: `POST /api/v1/loan-applications/{id}/documents`
6. Attach collateral / guarantors when the product requires them:
   - Register collateral: `POST /api/v1/collaterals`, then allocate: `POST /api/v1/loan-applications/{applicationId}/collaterals`
   - Register guarantor: `POST /api/v1/guarantors`, then link: `POST /api/v1/loan-applications/{applicationId}/guarantors`
7. Submit: `POST /api/v1/loan-applications/{id}/submit`

Track progress:

- My applications: `GET /api/v1/loan-applications/my-applications`
- Detail and history: `GET /api/v1/loan-applications/{id}` and `.../history`
- Withdraw if needed: `POST /api/v1/loan-applications/{id}/withdraw`

### 6.6 Accept a loan offer

After credit and approval (staff side, next section), an offer is issued.

1. List offers: `GET /api/v1/customers/me/loan-offers`
2. Inspect schedule and agreement:
   - `GET /api/v1/loan-offers/{id}/schedule`
   - `GET /api/v1/loan-offers/{id}/agreement`
   - PDF: `GET /api/v1/loan-offers/{id}/agreement/document`
3. Accept with agreement metadata: `POST /api/v1/loan-offers/{id}/accept`

Prefer the loan-offer accept route for customer screens. Decline with `POST /api/v1/loan-offers/{id}/decline` if the customer rejects the terms.

### 6.7 Use the customer dashboard after disbursement

```http
GET /api/v1/dashboard/customer
GET /api/v1/dashboard/customer/loans
GET /api/v1/dashboard/customer/repayments
```

Loan account detail, balance, schedule, and statement:

```http
GET /api/v1/loan-accounts/{id}
GET /api/v1/loan-accounts/{id}/balance
GET /api/v1/loan-accounts/{id}/schedule
GET /api/v1/loan-accounts/{id}/statement
```

Notifications: `GET /api/v1/notifications`, mark read with `POST /api/v1/notifications/{id}/read`.

Complaints: `POST /api/v1/complaints`, then follow up under `/api/v1/complaints/{id}`.

### 6.8 Password recovery

1. `POST /api/v1/auth/forgot-password` (same response whether the account exists)
2. `POST /api/v1/auth/reset-password` with the OTP — do **not** call `verify-otp` first; that consumes the code and reset then returns `OTP_REUSED`
3. All sessions for that account are revoked after a successful reset

---

## 7. Staff lending workflow

After a customer submits an application, staff move it through credit, approval, offer, and disbursement.

### 7.1 Application queue and transitions

```http
GET /api/v1/admin/loan-applications/queue
POST /api/v1/admin/loan-applications/{id}/transitions
```

Use transitions to move the application through the configured status path (for example return for correction, advance after completeness checks). Customers can also update a returned application with `PUT /api/v1/loan-applications/{id}` and resubmit.

### 7.2 Credit assessment

1. Open assessment: `POST /api/v1/credit-assessments` → **201**
2. Bureau check: `POST /api/v1/credit-assessments/{id}/bureau-check`
3. Evaluate: `POST /api/v1/credit-assessments/{id}/evaluate`
4. Comment and recommend:
   - `POST /api/v1/credit-assessments/{id}/comments`
   - `POST /api/v1/credit-assessments/{id}/recommend`
5. Report: `GET /api/v1/credit-assessments/{id}/report`
6. Analyst queue: `GET /api/v1/admin/credit-assessments/queue`

### 7.3 Approvals (maker-checker)

1. Request approval: `POST /api/v1/approvals` → **201**
2. Approver queue: `GET /api/v1/approvals/my-queue`
3. Decide:
   - Approve stage: `POST /api/v1/approvals/{id}/approve`
   - Reject: `POST /api/v1/approvals/{id}/reject`
   - Return: `POST /api/v1/approvals/{id}/return`
   - Request information: `POST /api/v1/approvals/{id}/request-information`
   - Delegate: `POST /api/v1/approvals/{id}/delegate`
4. History: `GET /api/v1/approvals/{id}/history`

### 7.4 Generate and manage the offer

After the application is approved:

```http
POST /api/v1/loan-applications/{id}/generate-offer
```

Staff may cancel an unused offer with `POST /api/v1/loan-offers/{id}/cancel`. The customer accepts or declines as in section 6.6.

### 7.5 Disburse through core banking

Disbursement is an accepted instruction (**202**). The loan balance and cash position update only after core banking confirms the posting.

```http
POST /api/v1/admin/integrations/core-banking/disbursements
Authorization: Bearer <staffToken>
```

Then:

1. List or get the instruction: `GET /api/v1/admin/integrations/core-banking/transactions` / `.../{id}`
2. While state is `UNKNOWN`, enquire: `POST /api/v1/admin/integrations/core-banking/transactions/{id}/enquiry`
3. Reconcile when confirmed: `POST /api/v1/admin/integrations/core-banking/transactions/{id}/reconcile`
4. Health: `GET /api/v1/admin/integrations/core-banking/health`

Local default provider is `mock`. Do not point a developer machine at a production core. For Fineract or HTTP providers, set the `CORE_BANKING_*` variables described in the README.

### 7.6 Collect repayments

```http
POST /api/v1/repayments
```

Include a caller-supplied `idempotencyKey` in the body. The loan balance changes only after core banking confirms cash. Inspect allocation with `GET /api/v1/repayments/{id}`. Reverse with `POST /api/v1/repayments/{id}/reversal` after core confirms the reversal.

Staff can also post through the integration path:

```http
POST /api/v1/admin/integrations/core-banking/repayments
```

### 7.7 Servicing, collections, and compliance

| Need | Where |
| --- | --- |
| Settlement quote / settle | `POST /api/v1/loan-accounts/{id}/settlement-quote`, `.../settle` |
| Restructure | `POST /api/v1/loan-accounts/{id}/restructure` then admin approve/reject |
| Interest adjustment | `POST /api/v1/loan-accounts/{id}/interest-adjustments` (draft until another officer approves) |
| Collection cases | `/api/v1/collections/cases/**` |
| Compliance cases | `/api/v1/admin/compliance/**` |
| Accounting journals | `/api/v1/admin/accounting/journals/**` |
| Staff dashboards | `/api/v1/dashboard/branch`, `/credit`, `/collections`, `/operations` |
| Reports and exports | `/api/v1/reports/**` and `/api/v1/reports/exports` |

Large report exports: request with `POST /api/v1/reports/exports` (**202** when async), poll `GET /api/v1/reports/exports/{id}`, download with the one-time token from `.../download`.

---

## 8. End-to-end happy path (checklist)

Use this as a smoke path on a fresh local stack.

1. `docker compose up -d` and `mvn spring-boot:run`
2. Health and version endpoints return success
3. Staff login + MFA as bootstrap admin
4. Create a branch (if none exist) and confirm roles
5. Create → submit → approve → activate a loan product (two different officers for approve)
6. Register a customer, verify email and phone OTPs, login
7. Complete individual profile, upload a document, run KYC
8. Create a loan application against the active product, upload docs, submit
9. Staff: transition / credit assess / recommend / request approval / approve
10. Generate offer; customer accepts offer and downloads agreement
11. Staff submits disbursement; enquire until confirmed
12. Post a repayment with an idempotency key; confirm receipt and balances
13. Customer dashboard shows the loan and repayment history

---

## 9. Profiles and environments

| Profile | Purpose | API docs | Log format |
| --- | --- | --- | --- |
| `local` | Developer machine | On | Console |
| `development` | Shared development | On | JSON |
| `staging` | Pre-production | Off | JSON |
| `production` | Production | Off | JSON |

Select with `SPRING_PROFILES_ACTIVE`. Shared and production profiles take every credential from the environment and refuse local example secrets and the mock core banking provider.

Production reference files:

- [`.env.production.example`](../.env.production.example)
- [`docker-compose.prod.yml`](../docker-compose.prod.yml)
- [`docs/operations/deployment-runbook.md`](operations/deployment-runbook.md)

---

## 10. Common problems

| Symptom | What to check |
| --- | --- |
| App will not start | Docker Compose services up; `.env` present for `local`; JDK 21 |
| `401` on protected routes | Missing/expired bearer token; refresh once, then retry |
| `403` | Missing permission, MFA not enrolled, or password expired |
| `423 ACCOUNT_LOCKED` | Wait 15 minutes after five failed passwords |
| `429 RATE_LIMITED` | Slow down login/registration attempts |
| `OTP_REUSED` on password reset | Do not call `verify-otp` before `reset-password` |
| `TOKEN_REUSE` | Refresh tokens are single-use; serialize client refresh |
| Readiness down | PostgreSQL, Redis, or RabbitMQ unavailable |
| Core instruction stuck `UNKNOWN` | Call enquiry; do not blindly retry timed-out financial instructions |
| Swagger missing | Only enabled on `local` and `development` |

Core banking issues: [`docs/operations/core-banking-troubleshooting.md`](operations/core-banking-troubleshooting.md).

---

## 11. Related documentation

| Document | Use when |
| --- | --- |
| [README](../README.md) | Prerequisites, modules, schema overview |
| [API contract index](api/README.md) | Client integration entry point |
| [Authentication](api/authentication.md) | Tokens, MFA, OTP, refresh rules |
| [Endpoint catalogue](api/endpoint-catalogue.md) | Every operation by tag |
| [React integration](api/react-integration.md) | Browser client rules |
| [Flutter integration](api/flutter-integration.md) | Mobile client rules |
| [File uploads](api/file-uploads.md) | Multipart upload and download |
| [Deployment runbook](operations/deployment-runbook.md) | Production cutover and rollback |
| [Security assessment](security/security-assessment.md) | Threat model and controls |
