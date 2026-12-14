import { ThemeProvider } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { theme } from '../../../theme/theme'
import { authValue, userFixture } from '../../../tests/fixtures'
import { AuthStateProvider } from '../../authentication/components/AuthStateProvider'
import { ApplicationWorkspaceContext, type ApplicationWorkspaceValue } from '../hooks/application-context'
import type { LoanApplication } from '../types'
import { ApplicationHistoryPage } from './ApplicationHistoryPage'
import { ApplicationListPage } from './ApplicationListPage'
import { ApplicationWithdrawPage } from './ApplicationWithdrawPage'
import { ApplicationWizardPage } from './ApplicationWizardPage'

vi.mock('../services', () => ({
  listApplications: vi.fn(),
  listMyApplications: vi.fn(),
  getApplicationHistory: vi.fn(),
  getLoanApplication: vi.fn(),
  getMyCustomer: vi.fn(),
  listApplicationDocuments: vi.fn(),
  submitApplication: vi.fn(),
  updateApplication: vi.fn(),
  createApplication: vi.fn(),
  uploadApplicationDocument: vi.fn(),
  withdrawApplication: vi.fn(),
  requestAdditionalInformation: vi.fn(),
  getApplicationSummary: vi.fn(),
}))

vi.mock('../../loan-products/services', () => ({
  getLoanProduct: vi.fn(),
  listProductsForNewApplications: vi.fn(),
}))

vi.mock('../../customers/services', () => ({
  getCustomer: vi.fn(),
  searchCustomers: vi.fn(),
  listBankAccounts: vi.fn(),
}))

import { getCustomer } from '../../customers/services'
import { getLoanProduct } from '../../loan-products/services'
import { getApplicationHistory, getLoanApplication, listApplicationDocuments, listApplications, submitApplication } from '../services'

const listApplicationsMock = vi.mocked(listApplications)
const historyMock = vi.mocked(getApplicationHistory)
const getLoanApplicationMock = vi.mocked(getLoanApplication)
const submitApplicationMock = vi.mocked(submitApplication)
const getCustomerMock = vi.mocked(getCustomer)
const getLoanProductMock = vi.mocked(getLoanProduct)
const documentsMock = vi.mocked(listApplicationDocuments)

const APPLICATION_ID = '11111111-1111-4111-8111-111111111111'
const CUSTOMER_ID = '22222222-2222-4222-8222-222222222222'
const PRODUCT_ID = '33333333-3333-4333-8333-333333333333'

function renderWith(children: ReactNode, permissions: string[] = ['LOAN_APPLICATION_VIEW', 'LOAN_APPLICATION_CREATE']) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ status: 'authenticated', user: userFixture({ permissions }) })}>
          <MemoryRouter>{children}</MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

function application(): LoanApplication {
  return {
    id: APPLICATION_ID,
    reference: 'LA-2026-0008',
    customerId: CUSTOMER_ID,
    customerSegment: 'INDIVIDUAL',
    productId: PRODUCT_ID,
    productCode: 'PERSONAL',
    productName: 'Personal loan',
    productVersionId: null,
    productVersionNumber: 1,
    status: 'DRAFT',
    revisionNumber: 1,
    correctionOpen: false,
    amount: '250000.00',
    currencyCode: 'NGN',
    purpose: 'Working capital',
    tenure: 12,
    tenureUnit: 'MONTHS',
    repaymentFrequency: 'MONTHLY',
    disbursementAccountId: '44444444-4444-4444-8444-444444444444',
    disbursementAccountMasked: '0123',
    individualFinancials: {
      monthlyIncome: '400000.00',
      otherIncome: null,
      monthlyExpenses: '120000.00',
      employmentStatus: 'UNEMPLOYED',
      employerName: null,
      jobTitle: null,
      employmentStartDate: null,
    },
    smeFinancials: null,
    obligations: [],
    guarantors: [],
    collaterals: [],
    documents: [],
    channel: 'WEB',
    submittedAt: null,
    withdrawnAt: null,
    decisionReason: null,
    createdAt: '2026-12-13T00:00:00Z',
    updatedAt: '2026-12-13T00:00:00Z',
  }
}

function workspace(current: LoanApplication = application()): ApplicationWorkspaceValue {
  return {
    portal: 'CUSTOMER',
    application: current,
    product: null,
    editable: true,
    refresh: vi.fn(),
  }
}

describe('loan application screens', () => {
  beforeEach(() => {
    listApplicationsMock.mockReset()
    historyMock.mockReset()
    getLoanApplicationMock.mockReset()
    submitApplicationMock.mockReset()
    getCustomerMock.mockReset()
    getLoanProductMock.mockReset()
    documentsMock.mockReset()
    getCustomerMock.mockResolvedValue({
      id: CUSTOMER_ID,
      customerReference: 'CUS-1',
      customerType: 'INDIVIDUAL',
      status: 'ACTIVE',
      category: 'RETAIL',
      displayName: 'Ada Okonkwo',
      email: 'ada@example.com',
      phoneNumber: '+2348012345678',
      userId: null,
      branchId: null,
      kycStatus: 'VERIFIED',
      riskClassification: null,
      blacklisted: false,
      blacklistReason: null,
      complianceHold: false,
      complianceHoldReason: null,
      disbursementAllowed: true,
      disbursementBlockedReasons: null,
      individual: null,
      sme: null,
      addresses: null,
      directors: null,
      beneficialOwners: null,
      authorisedRepresentatives: null,
      createdAt: '2026-12-13T00:00:00Z',
      updatedAt: '2026-12-13T00:00:00Z',
    })
    getLoanProductMock.mockResolvedValue({
      id: PRODUCT_ID,
      productCode: 'PERSONAL',
      category: 'UNSECURED',
      status: 'ACTIVE',
      currentVersion: {
        productName: 'Personal loan',
        customerSegment: 'INDIVIDUAL',
        currencyCode: 'NGN',
        minimumAmount: '1000.00',
        maximumAmount: '500000.00',
        minimumTenure: 1,
        maximumTenure: 24,
        tenureUnit: 'MONTHS',
        repaymentFrequency: 'MONTHLY',
        guarantorRequired: false,
        eligibilityRules: [{ ruleCode: 'MAX_ACTIVE_APPLICATIONS', description: '1' }],
        documents: [],
        collateralRules: [],
      },
    })
    documentsMock.mockResolvedValue([])
  })

  it('lists the reference and the status returned by the bank', async () => {
    listApplicationsMock.mockResolvedValue({
      items: [
        {
          id: APPLICATION_ID,
          reference: 'LA-2026-0008',
          customerId: CUSTOMER_ID,
          customerName: 'Ada Okonkwo',
          customerSegment: 'INDIVIDUAL',
          productId: PRODUCT_ID,
          productCode: 'PERSONAL',
          productName: 'Personal loan',
          status: 'UNDER_REVIEW',
          amount: '250000.00',
          currencyCode: 'NGN',
          tenure: 12,
          tenureUnit: 'MONTHS',
          repaymentFrequency: 'MONTHLY',
          revisionNumber: 1,
          correctionOpen: false,
          channel: 'WEB',
          submittedAt: '2026-12-13T08:00:00Z',
          updatedAt: '2026-12-13T08:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      total: 1,
    })
    renderWith(<ApplicationListPage portal="STAFF" />)
    expect(await screen.findByRole('link', { name: 'LA-2026-0008' })).toBeInTheDocument()
    expect(screen.getByText('Under Review')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
  })

  it('shows the recorded status timeline and does not offer a transition', async () => {
    historyMock.mockResolvedValue({
      statuses: [
        {
          id: '55555555-5555-4555-8555-555555555555',
          fromStatus: 'SUBMITTED',
          toStatus: 'UNDER_REVIEW',
          reason: 'Queued for review',
          actorId: null,
          occurredAt: '2026-12-13T09:00:00Z',
        },
      ],
      events: [{ id: '66666666-6666-4666-8666-666666666666', eventType: 'SUBMITTED', payload: { reference: 'LA-2026-0008' }, actorId: null, occurredAt: '2026-12-13T08:00:00Z' }],
    })
    renderWith(
      <ApplicationWorkspaceContext.Provider value={workspace({ ...application(), status: 'UNDER_REVIEW' })}>
        <ApplicationHistoryPage />
      </ApplicationWorkspaceContext.Provider>,
    )
    expect(await screen.findByText('Queued for review')).toBeInTheDocument()
    expect(screen.getByText('Submitted')).toBeInTheDocument()
    expect(screen.getByText('Under Review')).toBeInTheDocument()
    expect(screen.getByText('reference: LA-2026-0008')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /approve|reject|move/i })).not.toBeInTheDocument()
  })

  it('asks for a withdrawal reason before calling the bank', async () => {
    const user = userEvent.setup()
    renderWith(
      <ApplicationWorkspaceContext.Provider value={workspace()}>
        <ApplicationWithdrawPage />
      </ApplicationWorkspaceContext.Provider>,
    )
    await user.click(screen.getByRole('button', { name: 'Withdraw application' }))
    expect(await screen.findByText('Enter the reason for withdrawal')).toBeInTheDocument()
  })

  it('submits a complete draft once', async () => {
    getLoanApplicationMock.mockResolvedValue(application())
    submitApplicationMock.mockResolvedValue({ ...application(), status: 'SUBMITTED' })
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ThemeProvider theme={theme}>
          <AuthStateProvider value={authValue({ status: 'authenticated', user: userFixture({ permissions: ['LOAN_APPLICATION_CREATE'] }) })}>
            <MemoryRouter initialEntries={[`/applications/${APPLICATION_ID}/edit?step=8`]}>
              <Routes>
                <Route path="/applications/:applicationId/edit" element={<ApplicationWizardPage portal="STAFF" />} />
                <Route path="/staff/applications/:applicationId" element={<p>Application saved</p>} />
              </Routes>
            </MemoryRouter>
          </AuthStateProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    )
    const submit = await screen.findByRole('button', { name: 'Submit application' })
    await waitFor(() => expect(submit).toBeEnabled())
    fireEvent.click(submit)
    fireEvent.click(submit)
    await waitFor(() => expect(submitApplicationMock).toHaveBeenCalledTimes(1))
    expect(submitApplicationMock).toHaveBeenCalledWith(APPLICATION_ID)
  })
})
