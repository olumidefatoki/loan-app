import { ThemeProvider } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MockAdapter from 'axios-mock-adapter'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AppRoutes } from '../../app/routes'
import { api } from '../../services/apiClient'
import { theme } from '../../theme/theme'
import { authValue, userFixture } from '../../tests/fixtures'
import type { ApiSuccess } from '../../types/api'
import { AuthStateProvider } from '../authentication/components/AuthStateProvider'
import type { Agreement, LoanOffer } from './types'

const OFFER_ID = '11111111-1111-4111-8111-111111111111'
const APPLICATION_ID = '22222222-2222-4222-8222-222222222222'
const CUSTOMER_ID = '33333333-3333-4333-8333-333333333333'
const CHECKSUM = 'abc123def456'

function ok<T>(data: T): ApiSuccess<T> {
  return {
    success: true,
    code: 'OK',
    message: 'Success',
    data,
    correlationId: 'cid',
    timestamp: '2026-12-14T00:00:00Z',
  }
}

function sampleOffer(overrides: Partial<LoanOffer> = {}): LoanOffer {
  return {
    id: OFFER_ID,
    reference: 'OFF-2026-0004',
    applicationId: APPLICATION_ID,
    applicationReference: 'APP-4',
    customerId: CUSTOMER_ID,
    customerName: 'Chioma Adeyemi',
    customerReference: 'CUS-4',
    status: 'ISSUED',
    expiresAt: '2026-12-28T00:00:00Z',
    acceptedAt: null,
    version: 4,
    offerVersion: 1,
    engineVersion: 'calc-1',
    calculationFingerprint: 'finger',
    terms: {
      productId: null,
      productCode: 'WC',
      productName: 'Working capital',
      productVersionId: null,
      principal: '250000.00',
      currencyCode: 'NGN',
      interestRate: '18.5',
      interestMethod: 'REDUCING_BALANCE',
      interestPeriod: 'ANNUAL',
      tenure: 12,
      tenureUnit: 'MONTHS',
      repaymentFrequency: 'MONTHLY',
      dayCountConvention: null,
      roundingPrecision: null,
      roundingMethod: null,
      gracePeriodDays: null,
      instalmentAmount: '23000.00',
      processingFees: '2500.00',
      otherFees: '0.00',
      taxes: '187.50',
      taxRate: '7.5',
      totalInterest: '1500.50',
      totalRepayment: '251500.50',
      netDisbursement: '247312.50',
      disbursementDate: '2026-12-14',
      fees: [{ type: 'PROCESSING', name: 'Processing', calculation: 'FLAT', amount: '2500.00', rate: null, charged: '2500.00' }],
      disbursementConditions: null,
      collateralDetails: null,
      guarantorDetails: null,
      defaultProvisions: null,
    },
    agreementId: '44444444-4444-4444-8444-444444444444',
    agreementChecksum: CHECKSUM,
    signatureDisclaimer: 'This acceptance is an electronic record.',
    ...overrides,
  }
}

function sampleAgreement(accepted: boolean): Agreement {
  return {
    id: '44444444-4444-4444-8444-444444444444',
    offerId: OFFER_ID,
    offerVersion: 1,
    kind: 'LOAN',
    templateId: null,
    templateVersion: 2,
    checksumSha256: CHECKSUM,
    sizeBytes: 1200,
    contentType: 'application/pdf',
    fileName: 'off-2026-0004-loan-v1.pdf',
    frozenAt: '2026-12-14T00:00:00Z',
    supersededAt: null,
    renderedText: 'The borrower will repay the approved principal on the stored schedule.',
    integrity: 'SHA-256',
    acceptance: accepted
      ? {
          id: '55555555-5555-4555-8555-555555555555',
          acceptedAt: '2026-12-14T12:00:00Z',
          identityVerificationReference: 'KYC-REF-1001',
          kycStatus: 'VERIFIED',
          signatureProvider: 'PLATFORM_RECORD',
          signatureAssurance: 'RECORDED_ACCEPTANCE',
          signatureReference: 'sig-1001',
          disclaimer: 'This acceptance is an electronic record.',
        }
      : null,
    related: [],
    signatureDisclaimer: 'This acceptance is an electronic record.',
  }
}

function renderAt(path: string, principal: 'STAFF' | 'CUSTOMER', permissions: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={theme}>
        <AuthStateProvider
          value={authValue({
            status: 'authenticated',
            user: userFixture({
              principalType: principal,
              permissions,
              roles: principal === 'CUSTOMER' ? ['CUSTOMER'] : ['LOAN_OFFICER'],
              fullName: 'Chioma Adeyemi',
            }),
          })}
        >
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

function mockCustomerOffer(record: LoanOffer, accepted = false) {
  mock.onGet(`/api/v1/loan-offers/${OFFER_ID}`).reply(() => [200, ok(record)])
  mock.onGet(`/api/v1/loan-offers/${OFFER_ID}/schedule`).reply(200, ok([
    {
      instalmentNumber: 1,
      dueDate: '2026-01-15',
      openingBalance: '250000.00',
      principalDue: '20000.00',
      interestDue: '3000.00',
      instalmentAmount: '23000.00',
      closingBalance: '230000.00',
    },
    {
      instalmentNumber: 12,
      dueDate: '2026-12-15',
      openingBalance: '23000.00',
      principalDue: '21000.00',
      interestDue: '2000.00',
      instalmentAmount: '23000.00',
      closingBalance: '0.00',
    },
  ]))
  mock.onGet(`/api/v1/loan-offers/${OFFER_ID}/agreement`).reply(() => [200, ok(sampleAgreement(accepted))])
  mock.onGet('/api/v1/customers/me').reply(200, ok({
    id: CUSTOMER_ID,
    displayName: 'Chioma Adeyemi',
    kycStatus: 'VERIFIED',
    blacklisted: false,
    complianceHold: false,
  }))
  mock.onGet(`/api/v1/customers/${CUSTOMER_ID}/kyc`).reply(200, ok({
    kycStatus: 'VERIFIED',
    checks: [{ outcome: 'CLEAR', reference: 'KYC-REF-1001', completedAt: '2026-12-01T00:00:00Z' }],
  }))
}

let mock: MockAdapter

describe('loan offer screens', () => {
  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('lists only the offers returned for the signed-in customer', async () => {
    mock.onGet('/api/v1/customers/me/loan-offers').reply(200, ok({
      items: [{
        id: OFFER_ID,
        reference: 'OFF-2026-0004',
        applicationId: APPLICATION_ID,
        applicationReference: 'APP-4',
        productName: 'Working capital',
        status: 'ISSUED',
        principal: '250000.00',
        currencyCode: 'NGN',
        instalmentAmount: '23000.00',
        expiresAt: '2026-12-28T00:00:00Z',
        version: 4,
      }],
      page: 0,
      size: 25,
      total: 1,
    }))
    renderAt('/customer/offers/list', 'CUSTOMER', [])
    expect(await screen.findByRole('link', { name: 'OFF-2026-0004' })).toHaveAttribute('href', `/customer/offers/${OFFER_ID}`)
    expect(mock.history.get.some((request) => request.url === '/api/v1/customers/me/loan-offers')).toBe(true)
  })

  it('shows offer terms from the offer and schedule responses', async () => {
    mockCustomerOffer(sampleOffer())
    renderAt(`/customer/offers/${OFFER_ID}`, 'CUSTOMER', [])
    expect(await screen.findByRole('definition', { name: 'Customer name' })).toHaveTextContent('Chioma Adeyemi')
    expect(screen.getByRole('definition', { name: 'Total interest' })).toHaveTextContent('1,500.50')
    expect(screen.getByRole('definition', { name: 'First repayment date' })).toHaveTextContent('15 Jan 2026')
    expect(screen.getByRole('definition', { name: 'Final repayment date' })).toHaveTextContent('15 Dec 2026')
  })

  it('does not offer acceptance once the offer has expired', async () => {
    mockCustomerOffer(sampleOffer({ status: 'EXPIRED', expiresAt: '2026-12-01T00:00:00Z' }))
    renderAt(`/customer/offers/${OFFER_ID}/accept`, 'CUSTOMER', [])
    expect(await screen.findByText(/cannot be accepted/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Record acceptance' })).not.toBeInTheDocument()
  })

  it('records acceptance only after the offer service accepts the request', async () => {
    let accepted = false
    let body: Record<string, unknown> | null = null
    mock.onGet(`/api/v1/loan-offers/${OFFER_ID}`).reply(() => [200, ok(sampleOffer(accepted ? { status: 'ACCEPTED', acceptedAt: '2026-12-14T12:00:00Z', version: 5 } : {}))])
    mock.onGet(`/api/v1/loan-offers/${OFFER_ID}/schedule`).reply(200, ok([]))
    mock.onGet(`/api/v1/loan-offers/${OFFER_ID}/agreement`).reply(() => [200, ok(sampleAgreement(accepted))])
    mock.onGet('/api/v1/customers/me').reply(200, ok({
      id: CUSTOMER_ID,
      displayName: 'Chioma Adeyemi',
      kycStatus: 'VERIFIED',
      blacklisted: false,
      complianceHold: false,
    }))
    mock.onGet(`/api/v1/customers/${CUSTOMER_ID}/kyc`).reply(200, ok({
      kycStatus: 'VERIFIED',
      checks: [{ outcome: 'CLEAR', reference: 'KYC-REF-1001', completedAt: '2026-12-01T00:00:00Z' }],
    }))
    mock.onPost(`/api/v1/loan-offers/${OFFER_ID}/accept`).reply((config) => {
      body = JSON.parse(config.data as string) as Record<string, unknown>
      accepted = true
      return [200, ok(sampleOffer({ status: 'ACCEPTED', acceptedAt: '2026-12-14T12:00:00Z', version: 5 }))]
    })
    const user = userEvent.setup()
    renderAt(`/customer/offers/${OFFER_ID}/accept`, 'CUSTOMER', [])
    const reference = await screen.findByLabelText('Identity verification reference')
    await waitFor(() => expect(reference).toHaveValue('KYC-REF-1001'))
    expect(screen.queryByText(/recorded this acceptance/i)).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'I have read this agreement version' }))
    await user.click(screen.getByRole('button', { name: 'Record acceptance' }))
    await waitFor(() => {
      expect(body).toEqual({
        version: 4,
        identityVerificationReference: 'KYC-REF-1001',
        agreementRead: true,
        expectedChecksum: CHECKSUM,
      })
    })
    expect(await screen.findByText(/The offer service recorded this acceptance/i)).toBeInTheDocument()
    expect(screen.getByRole('definition', { name: 'Signature provider' })).toHaveTextContent('Platform record')
  })

  it('shows the agreement text returned by the offer service', async () => {
    mockCustomerOffer(sampleOffer())
    renderAt(`/customer/offers/${OFFER_ID}/agreement`, 'CUSTOMER', [])
    expect(await screen.findByRole('article', { name: 'Loan agreement' })).toHaveTextContent('approved principal on the stored schedule')
    expect(screen.getByRole('definition', { name: 'Checksum' })).toHaveTextContent(CHECKSUM)
  })

  it('shows signature evidence from the agreement acceptance', async () => {
    mockCustomerOffer(sampleOffer({ status: 'ACCEPTED', acceptedAt: '2026-12-14T12:00:00Z' }), true)
    renderAt(`/customer/offers/${OFFER_ID}/signature`, 'CUSTOMER', [])
    expect(await screen.findByRole('definition', { name: 'Signature reference' })).toHaveTextContent('sig-1001')
    expect(screen.getByRole('definition', { name: 'Signature assurance' })).toHaveTextContent('Recorded acceptance')
  })

  it('does not confirm an offer that the service has not accepted', async () => {
    mockCustomerOffer(sampleOffer())
    renderAt(`/customer/offers/${OFFER_ID}/confirmation`, 'CUSTOMER', [])
    expect(await screen.findByText(/This offer is not accepted/i)).toBeInTheDocument()
  })

  it('blocks staff who cannot view offers', async () => {
    renderAt('/staff/offers', 'STAFF', [])
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
  })

  it('sends a generate request for an approved application', async () => {
    let body: Record<string, unknown> | null = null
    mock.onPost(`/api/v1/loan-applications/${APPLICATION_ID}/generate-offer`).reply((config) => {
      body = JSON.parse(config.data as string) as Record<string, unknown>
      return [201, ok(sampleOffer())]
    })
    mock.onGet(`/api/v1/loan-offers/${OFFER_ID}`).reply(200, ok(sampleOffer()))
    mock.onGet(`/api/v1/loan-offers/${OFFER_ID}/schedule`).reply(200, ok([]))
    mock.onGet(`/api/v1/loan-offers/${OFFER_ID}/agreement`).reply(200, ok(sampleAgreement(false)))
    const user = userEvent.setup()
    renderAt('/staff/offers/generate', 'STAFF', ['LOAN_OFFER_MANAGE'])
    await user.type(await screen.findByLabelText('Application id'), APPLICATION_ID)
    await user.click(screen.getByRole('button', { name: 'Generate offer' }))
    await waitFor(() => {
      expect(body).toEqual({ issue: true })
    })
    expect(await screen.findByRole('definition', { name: 'Loan reference' })).toHaveTextContent('OFF-2026-0004')
  })
})
