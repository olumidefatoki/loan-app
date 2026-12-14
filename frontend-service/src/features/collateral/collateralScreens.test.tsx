import { ThemeProvider } from '@mui/material'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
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
import type { CollateralDetail, Guarantor } from './types'

const COLLATERAL_ID = '11111111-1111-4111-8111-111111111111'
const APPLICATION_ID = '22222222-2222-4222-8222-222222222222'
const CUSTOMER_ID = '33333333-3333-4333-8333-333333333333'
const GUARANTOR_ID = '44444444-4444-4444-8444-444444444444'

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

function detail(status = 'APPROVED'): CollateralDetail {
  return {
    collateral: {
      id: COLLATERAL_ID,
      reference: 'COL-2026-0007',
      customerId: CUSTOMER_ID,
      collateralType: 'VEHICLE',
      description: 'Toyota Hilux',
      ownerName: 'Chioma Adeyemi',
      ownerIdentifier: null,
      identificationNumber: 'ABC-123',
      location: 'Lagos',
      marketValue: '8000000.00',
      forcedSaleValue: '5000000.00',
      eligibleLendingValue: '4000000.00',
      currencyCode: 'NGN',
      lendingRatio: '0.500000',
      valuationDate: '2026-12-01',
      valuationExpiresOn: '2027-12-01',
      valuationExpired: false,
      valuerName: 'Ada Okonkwo',
      valuerReference: null,
      verificationStatus: status,
      ownershipStatus: 'VERIFIED',
      documentStatus: 'VERIFIED',
      legalStatus: 'VERIFIED',
      insuranceStatus: 'VERIFIED',
      encumbranceStatus: 'CLEAR',
      allocatedAmount: '1000000.00',
      availableAmount: '3000000.00',
      approvedBy: '55555555-5555-4555-8555-555555555555',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-02T00:00:00Z',
    },
    valuations: [],
    documents: [],
    insurance: null,
    encumbrances: [],
    allocations: [
      {
        id: '66666666-6666-4666-8666-666666666666',
        applicationId: APPLICATION_ID,
        allocatedAmount: '1000000.00',
        sharedSecurity: false,
        status: 'ACTIVE',
        allocatedAt: '2026-12-02T00:00:00Z',
        releasedAt: null,
      },
    ],
    releases: [],
  }
}

function guarantor(): Guarantor {
  return {
    id: GUARANTOR_ID,
    reference: 'GUA-2026-0003',
    fullName: 'Tunde Bakare',
    phoneNumber: '+2348011112222',
    email: null,
    addressLine: '12 Broad Street',
    bvnMasked: '******8901',
    ninMasked: '******4321',
    bvnVerificationReference: 'BVN-1',
    ninVerificationReference: 'NIN-1',
    employmentStatus: 'EMPLOYED',
    employerName: 'Northwind',
    jobTitle: 'Manager',
    monthlyIncome: '400000.00',
    monthlyObligations: '50000.00',
    verificationStatus: 'VERIFIED',
    acceptanceStatus: 'PENDING',
    approvedSecurity: false,
    consentRecorded: true,
    rejectionReason: null,
    documents: [],
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-02T00:00:00Z',
  }
}

function renderStaff(path: string, permissions: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <ThemeProvider theme={theme}>
          <AuthStateProvider value={authValue({ status: 'authenticated', user: userFixture({ permissions, roles: ['COLLATERAL_OFFICER'] }) })}>
            <MemoryRouter initialEntries={[path]}>
              <AppRoutes />
            </MemoryRouter>
          </AuthStateProvider>
        </ThemeProvider>
      </LocalizationProvider>
    </QueryClientProvider>,
  )
}

describe('collateral screens', () => {
  let mock: MockAdapter

  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('shows register totals returned by the collateral listing', async () => {
    mock.onGet('/api/v1/collaterals').reply((config) => {
      const status = config.params?.status as string | undefined
      if (status === 'PENDING') {
        return [200, ok({ items: [], page: 0, size: 1, total: 3 })]
      }
      if (status) {
        return [200, ok({ items: [], page: 0, size: 1, total: 0 })]
      }
      return [
        200,
        ok({
          items: [
            {
              id: COLLATERAL_ID,
              reference: 'COL-2026-0007',
              collateralType: 'LAND',
              verificationStatus: 'PENDING',
            },
          ],
          page: 0,
          size: 5,
          total: 8,
        }),
      ]
    })
    renderStaff('/staff/collateral', ['COLLATERAL_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Pending' })).toHaveTextContent('3')
    expect(screen.getByRole('link', { name: /COL-2026-0007/ })).toHaveAttribute('href', `/staff/collateral/${COLLATERAL_ID}`)
  })

  it('lists collateral from the service', async () => {
    mock.onGet('/api/v1/collaterals').reply(200, ok({ items: [detail().collateral], page: 0, size: 20, total: 1 }))
    renderStaff('/staff/collateral/list', ['COLLATERAL_VIEW'])
    expect(await screen.findByRole('link', { name: 'COL-2026-0007' })).toHaveAttribute('href', `/staff/collateral/${COLLATERAL_ID}`)
  })

  it('shows the security, current allocation, and blocks allocation until verification', async () => {
    mock.onGet(`/api/v1/collaterals/${COLLATERAL_ID}`).reply(200, ok(detail('PENDING')))
    renderStaff(`/staff/collateral/${COLLATERAL_ID}/allocation`, ['COLLATERAL_VIEW', 'COLLATERAL_MANAGE'])
    expect(await screen.findByRole('definition', { name: 'Eligible lending value' })).toHaveTextContent('4,000,000')
    expect(screen.getByText('Only verified collateral can be allocated. This record is pending.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Allocate collateral' })).not.toBeInTheDocument()
    expect(screen.getByText(APPLICATION_ID)).toBeInTheDocument()
  })

  it('sends an allocation and shows the service over-allocation error', async () => {
    mock.onGet(`/api/v1/collaterals/${COLLATERAL_ID}`).reply(200, ok(detail('APPROVED')))
    let body: Record<string, unknown> | null = null
    mock.onPost(`/api/v1/loan-applications/${APPLICATION_ID}/collaterals`).reply((config) => {
      body = JSON.parse(config.data as string) as Record<string, unknown>
      return [
        409,
        {
          success: false,
          code: 'CONFLICT',
          message: 'Collateral cannot be over-allocated',
          errors: [],
          correlationId: 'cid',
          timestamp: '2026-12-14T00:00:00Z',
          path: `/api/v1/loan-applications/${APPLICATION_ID}/collaterals`,
        },
      ]
    })
    const user = userEvent.setup()
    renderStaff(`/staff/collateral/${COLLATERAL_ID}/allocation`, ['COLLATERAL_MANAGE'])
    await user.type(await screen.findByLabelText('Loan application id'), APPLICATION_ID)
    await user.type(screen.getByLabelText('Amount to allocate'), '9000000.00')
    await user.click(screen.getByRole('button', { name: 'Allocate collateral' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Collateral cannot be over-allocated')
    expect(body).toEqual({
      collateralId: COLLATERAL_ID,
      allocatedAmount: '9000000.00',
      sharedSecurity: false,
    })
  })

  it('hides release from officers who cannot authorise it', async () => {
    mock.onGet(`/api/v1/collaterals/${COLLATERAL_ID}`).reply(200, ok(detail('APPROVED')))
    renderStaff(`/staff/collateral/${COLLATERAL_ID}/release`, ['COLLATERAL_VIEW'])
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
    expect(screen.getByText('Collateral cannot be released without permission to authorise a release.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Settlement reference')).not.toBeInTheDocument()
  })

  it('shows guarantor consent status from the service', async () => {
    mock.onGet(`/api/v1/guarantors/${GUARANTOR_ID}`).reply(200, ok(guarantor()))
    renderStaff(`/staff/collateral/guarantors/${GUARANTOR_ID}/consent`, ['GUARANTOR_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Consent status' })).toHaveTextContent('Recorded')
    expect(screen.getByRole('definition', { name: 'Consent recorded' })).toHaveTextContent('Yes')
    expect(screen.getByText('Guarantor consent is on record.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Upload consent document' })).not.toBeInTheDocument()
  })

  it('shows collateral audit history', async () => {
    mock.onGet(`/api/v1/collaterals/${COLLATERAL_ID}`).reply(200, ok(detail()))
    mock.onGet('/api/v1/admin/audit-logs').reply(200, ok({
      items: [
        {
          id: '77777777-7777-4777-8777-777777777777',
          action: 'COLLATERAL_ALLOCATED',
          actor: 'ada.okonkwo',
          actorRole: 'COLLATERAL_OFFICER',
          outcome: 'SUCCESS',
          occurredAt: '2026-12-02T10:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      total: 1,
      chainIntact: true,
    }))
    renderStaff(`/staff/collateral/${COLLATERAL_ID}/history`, ['COLLATERAL_VIEW', 'AUDIT_VIEW'])
    expect(await screen.findByText('Collateral allocated')).toBeInTheDocument()
    expect(screen.getByText(/ada.okonkwo/)).toBeInTheDocument()
  })
})
