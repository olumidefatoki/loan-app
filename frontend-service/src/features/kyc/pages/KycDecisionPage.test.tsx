import { ThemeProvider } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { theme } from '../../../theme/theme'
import { authValue, userFixture } from '../../../tests/fixtures'
import { AuthStateProvider } from '../../authentication/components/AuthStateProvider'
import { getCustomer, getCustomerKyc, listCustomerAudit, listCustomerDocuments } from '../../customers/services/customerApi'
import type { Customer, KycDetail } from '../../customers/types'
import { KycDecisionPage } from './KycDecisionPage'

vi.mock('../../customers/services/customerApi', () => ({
  getCustomer: vi.fn(),
  getCustomerKyc: vi.fn(),
  listCustomerDocuments: vi.fn(),
  listBankAccounts: vi.fn(),
  getScreening: vi.fn(),
  listCustomerAudit: vi.fn(),
  runKyc: vi.fn(),
  updateCustomer: vi.fn(),
}))

const customerId = '11111111-1111-4111-8111-111111111111'

function customer(kycStatus: Customer['kycStatus']): Customer {
  return {
    id: customerId,
    customerReference: 'CUS0001',
    customerType: 'INDIVIDUAL',
    status: 'PENDING',
    category: 'RETAIL',
    displayName: 'Ada Okonkwo',
    email: 'ada@example.com',
    phoneNumber: '+2348012345678',
    userId: null,
    branchId: null,
    kycStatus,
    riskClassification: null,
    blacklisted: false,
    blacklistReason: null,
    complianceHold: false,
    complianceHoldReason: null,
    disbursementAllowed: false,
    disbursementBlockedReasons: [],
    individual: {
      fullName: 'Ada Okonkwo',
      dateOfBirth: '1990-01-01',
      phoneNumber: '+2348012345678',
      email: 'ada@example.com',
      bvnMasked: '•••••••6789',
      ninMasked: '•••••••4321',
      employmentStatus: 'EMPLOYED',
      employerName: null,
      occupation: null,
      monthlyIncome: '1000.00',
      monthlyExpenses: '100.00',
      nextOfKinName: 'Tunde',
      nextOfKinRelationship: 'Brother',
      nextOfKinPhone: '+2348011111111',
      nextOfKinAddress: 'Lagos',
    },
    sme: null,
    addresses: [{
      id: 'address-1',
      addressType: 'RESIDENTIAL',
      line1: '14 Marina',
      line2: null,
      city: 'Lagos',
      state: 'Lagos',
      countryCode: 'NG',
      postalCode: null,
    }],
    directors: [],
    beneficialOwners: [],
    authorisedRepresentatives: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  }
}

function kyc(status: string): KycDetail {
  return {
    customerId,
    kycStatus: status,
    complianceHold: false,
    complianceHoldReason: null,
    disbursementAllowed: false,
    disbursementBlockedReasons: [],
    checks: [],
    reviewCases: [],
  }
}

function renderDecision(permissions: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ status: 'authenticated', user: userFixture({ permissions }) })}>
          <MemoryRouter initialEntries={[`/staff/kyc/${customerId}/decision`]}>
            <Routes>
              <Route path="/staff/kyc/:customerId/decision" element={<KycDecisionPage />} />
            </Routes>
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

describe('KycDecisionPage', () => {
  beforeEach(() => {
    vi.mocked(getCustomer).mockReset()
    vi.mocked(getCustomerKyc).mockReset()
    vi.mocked(listCustomerDocuments).mockReset()
    vi.mocked(listCustomerAudit).mockResolvedValue({ items: [], page: 0, size: 20, total: 0, chainIntact: true })
    vi.mocked(listCustomerDocuments).mockResolvedValue([])
  })

  it('hides verification and activation without create permission', async () => {
    vi.mocked(getCustomer).mockResolvedValue(customer('NOT_STARTED'))
    vi.mocked(getCustomerKyc).mockResolvedValue(kyc('NOT_STARTED'))
    renderDecision(['CUSTOMER_VIEW'])
    expect(await screen.findByText(/permission to create customers/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Run verification' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Activate customer' })).not.toBeInTheDocument()
  })

  it('keeps an unverified customer from being activated', async () => {
    vi.mocked(getCustomer).mockResolvedValue(customer('NOT_STARTED'))
    vi.mocked(getCustomerKyc).mockResolvedValue(kyc('NOT_STARTED'))
    renderDecision(['CUSTOMER_VIEW', 'CUSTOMER_CREATE'])
    expect(await screen.findByRole('button', { name: 'Run verification' })).toBeDisabled()
    expect(screen.getByText(/activates a customer only after KYC is verified/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Activate customer' })).not.toBeInTheDocument()
    expect(screen.queryByText('12345678901')).not.toBeInTheDocument()
  })

  it('offers activation only after the bank has verified KYC', async () => {
    vi.mocked(getCustomer).mockResolvedValue(customer('VERIFIED'))
    vi.mocked(getCustomerKyc).mockResolvedValue(kyc('VERIFIED'))
    vi.mocked(listCustomerDocuments).mockResolvedValue([
      {
        id: 'doc-1',
        documentType: 'IDENTITY',
        fileName: 'identity.pdf',
        contentType: 'application/pdf',
        sizeBytes: 10,
        checksumSha256: 'abc',
        malwareScanStatus: 'CLEAN',
        createdAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'doc-2',
        documentType: 'PROOF_OF_ADDRESS',
        fileName: 'address.pdf',
        contentType: 'application/pdf',
        sizeBytes: 10,
        checksumSha256: 'abc',
        malwareScanStatus: 'CLEAN',
        createdAt: '2026-01-01T00:00:00Z',
      },
    ])
    renderDecision(['CUSTOMER_VIEW', 'CUSTOMER_CREATE'])
    expect(await screen.findByRole('button', { name: 'Activate customer' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Run verification' })).toBeEnabled()
  })
})
