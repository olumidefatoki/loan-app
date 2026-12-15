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
import { formatMoney } from '../../utils/money'
import { AuthStateProvider } from '../authentication/components/AuthStateProvider'
import type { LoanAccount, Repayment, Schedule, Statement } from './types'

const LOAN_ID = '11111111-1111-4111-8111-111111111111'
const CUSTOMER_ID = '33333333-3333-4333-8333-333333333333'
const REPAYMENT_ID = '44444444-4444-4444-8444-444444444444'

function ok<T>(data: T): ApiSuccess<T> {
  return {
    success: true,
    code: 'OK',
    message: 'Success',
    data,
    correlationId: 'cid',
    timestamp: '2026-12-15T00:00:00Z',
  }
}

function sampleAccount(overrides: Partial<LoanAccount> = {}): LoanAccount {
  return {
    id: LOAN_ID,
    reference: 'LN-100',
    applicationId: null,
    customerId: CUSTOMER_ID,
    branchId: null,
    currencyCode: 'NGN',
    status: 'ACTIVE',
    originalPrincipal: '500000.00',
    outstandingPrincipal: '100.00',
    accruedInterest: '20.00',
    outstandingInterest: '20.00',
    outstandingFees: '5.00',
    outstandingPenalties: '1.00',
    overpayment: '0.00',
    totalOutstanding: '999.99',
    disbursementDate: '2026-01-15',
    maturityDate: '2027-01-15',
    accrualStart: '2026-01-15',
    lastAccruedThrough: '2026-06-01',
    interestMethod: 'REDUCING_BALANCE',
    interestRate: '18.5',
    repaymentFrequency: 'MONTHLY',
    dayCountConvention: 'ACTUAL_365',
    scheduleVersion: 1,
    coreDisbursementReference: 'CORE-1',
    activatedAt: '2026-01-15T00:00:00Z',
    closedAt: null,
    ...overrides,
  }
}

function sampleSchedule(): Schedule {
  return {
    loanAccountId: LOAN_ID,
    version: 1,
    status: 'CURRENT',
    engineVersion: 'calc-1',
    servicingVersion: 'servicing-1',
    fingerprint: 'finger',
    parameters: null,
    reason: 'Opening schedule',
    lines: [
      {
        number: 1,
        contractualDueDate: '2026-02-15',
        dueDate: '2026-02-16',
        openingBalance: '100.00',
        principalDue: '40.00',
        interestDue: '10.00',
        instalmentAmount: '55.00',
        closingBalance: '70.00',
        principalPaid: '40.00',
        interestPaid: '10.00',
        penaltyAccrued: '0.00',
        status: 'PAID',
      },
      {
        number: 2,
        contractualDueDate: '2026-03-15',
        dueDate: '2026-03-15',
        openingBalance: '70.00',
        principalDue: '30.00',
        interestDue: '8.00',
        instalmentAmount: '38.00',
        closingBalance: '40.00',
        principalPaid: '0.00',
        interestPaid: '0.00',
        penaltyAccrued: '1.25',
        status: 'SCHEDULED',
      },
    ],
  }
}

function sampleRepayment(overrides: Partial<Repayment> = {}): Repayment {
  return {
    id: REPAYMENT_ID,
    reference: 'RCPT-1',
    loanAccountId: LOAN_ID,
    channel: 'BANK_TRANSFER',
    status: 'POSTED',
    amount: '250.00',
    valueDate: '2026-06-01',
    settlement: false,
    feeCharged: '0.00',
    coreReference: 'CORE-RCPT',
    externalReference: null,
    allocationPolicyVersion: 1,
    failureReason: null,
    allocations: [
      { component: 'PRINCIPAL', amount: '200.00', scheduleItemId: null },
      { component: 'INTEREST', amount: '50.00', scheduleItemId: null },
    ],
    ...overrides,
  }
}

function sampleStatement(): Statement {
  return {
    loanAccountId: LOAN_ID,
    from: '2026-01-15',
    to: '2026-06-01',
    currencyCode: 'NGN',
    opening: null,
    movements: [],
    events: [{ eventType: 'REPAYMENT_REVERSED', payload: '{"repaymentId":"44444444-4444-4444-8444-444444444444"}', occurredAt: '2026-05-02T00:00:00Z' }],
    repayments: [
      sampleRepayment(),
      sampleRepayment({ id: '55555555-5555-4555-8555-555555555555', reference: 'RCPT-2', status: 'AWAITING_CONFIRMATION', amount: '10.00' }),
      sampleRepayment({ id: '66666666-6666-4666-8666-666666666666', reference: 'RCPT-3', status: 'MYSTERY', amount: '3.00', failureReason: null }),
      sampleRepayment({ id: '77777777-7777-4777-8777-777777777777', reference: 'RCPT-4', status: 'REVERSED', amount: '15.00' }),
    ],
    contractualInterest: '80.00',
    interestPaid: '50.00',
    unearnedInterest: '30.00',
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

function mockAccount(account: LoanAccount = sampleAccount()) {
  mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}`).reply(200, ok(account))
  mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}/schedule`).reply(200, ok(sampleSchedule()))
  mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}/balance`).reply(200, ok({
    loanAccountId: LOAN_ID,
    currencyCode: 'NGN',
    status: account.status,
    outstandingPrincipal: account.outstandingPrincipal,
    accruedInterest: account.accruedInterest,
    outstandingInterest: account.outstandingInterest,
    outstandingFees: account.outstandingFees,
    outstandingPenalties: account.outstandingPenalties,
    overpayment: account.overpayment,
    totalOutstanding: account.totalOutstanding,
    asOf: '2026-06-01',
  }))
  mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}/statement`).reply(200, ok(sampleStatement()))
  mock.onGet(`/api/v1/customers/${CUSTOMER_ID}`).reply(200, ok({
    id: CUSTOMER_ID,
    customerReference: 'CUS-9',
    displayName: 'Chioma Adeyemi',
    email: 'chioma@example.com',
    phoneNumber: '+2348011111111',
    status: 'ACTIVE',
  }))
  mock.onGet('/api/v1/customers/me').reply(200, ok({
    id: CUSTOMER_ID,
    customerReference: 'CUS-9',
    displayName: 'Chioma Adeyemi',
    email: 'chioma@example.com',
    phoneNumber: '+2348011111111',
    status: 'ACTIVE',
  }))
}

let mock: MockAdapter

describe('loan servicing screens', () => {
  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('blocks staff who cannot view loan accounts', async () => {
    renderAt('/staff/loans', 'STAFF', ['CUSTOMER_VIEW'])
    expect(await screen.findByText('You do not have access')).toBeInTheDocument()
    expect(mock.history.get.some((request) => request.url?.includes('/api/v1/loan-accounts'))).toBe(false)
  })

  it('shows account counts returned by the service', async () => {
    mock.onGet('/api/v1/loan-accounts').reply((config) => {
      const status = config.params?.status as string | undefined
      const totals: Record<string, number> = { ACTIVE: 4, CLOSED: 2, OVERDUE: 1, PENDING_ACTIVATION: 3 }
      if (status) {
        return [200, ok({ items: [], page: 0, size: 1, total: totals[status] ?? 0 })]
      }
      return [200, ok({ items: [sampleAccount()], page: 0, size: 5, total: 10 })]
    })
    renderAt('/staff/loans', 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Visible accounts' })).toHaveTextContent('10')
    expect(screen.getByRole('definition', { name: 'Active' })).toHaveTextContent('4')
    expect(screen.getByRole('definition', { name: 'Closed' })).toHaveTextContent('2')
    expect(screen.getByRole('link', { name: /LN-100/ })).toBeInTheDocument()
  })

  it('filters active and closed accounts through the list request', async () => {
    const user = userEvent.setup()
    mock.onGet('/api/v1/loan-accounts').reply((config) => {
      const status = config.params?.status as string | undefined
      const item = status === 'CLOSED' ? sampleAccount({ id: '88888888-8888-4888-8888-888888888888', reference: 'LN-CLOSED', status: 'CLOSED' }) : sampleAccount()
      return [200, ok({ items: [item], page: 0, size: 25, total: 1 })]
    })
    renderAt('/staff/loans/accounts', 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByRole('link', { name: 'LN-100' })).toBeInTheDocument()
    expect(mock.history.get.some((request) => request.params?.status === 'ACTIVE')).toBe(true)
    await user.click(screen.getByLabelText('Status'))
    await user.click(await screen.findByRole('option', { name: 'Closed' }))
    expect(await screen.findByRole('link', { name: 'LN-CLOSED' })).toBeInTheDocument()
    expect(mock.history.get.some((request) => request.params?.status === 'CLOSED')).toBe(true)
  })

  it('searches the loaded accounts by account number', async () => {
    const user = userEvent.setup()
    mock.onGet('/api/v1/loan-accounts').reply(200, ok({
      items: [
        sampleAccount(),
        sampleAccount({ id: '99999999-9999-4999-8999-999999999999', reference: 'LN-200' }),
      ],
      page: 0,
      size: 100,
      total: 2,
    }))
    renderAt('/staff/loans/accounts', 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByRole('link', { name: 'LN-100' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Search loan accounts'), 'LN-200')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByRole('link', { name: 'LN-200' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'LN-100' })).not.toBeInTheDocument()
  })

  it('shows loan account figures returned by the service', async () => {
    mockAccount()
    renderAt(`/staff/loans/${LOAN_ID}`, 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Loan account number' })).toHaveTextContent('LN-100')
    await waitFor(() => expect(screen.getByRole('definition', { name: /^Customer$/ })).toHaveTextContent('Chioma Adeyemi'))
    expect(screen.getByRole('definition', { name: 'Total outstanding' })).toHaveTextContent(formatMoney('999.99', 'NGN'))
    expect(screen.getByRole('definition', { name: 'Original principal' })).toHaveTextContent(formatMoney('500000.00', 'NGN'))
    expect(screen.getByRole('definition', { name: 'Disbursed amount' })).toHaveTextContent('Not supplied')
    expect(screen.getByRole('definition', { name: 'Next repayment date' })).toHaveTextContent('15 Mar 2026')
    expect(screen.getByRole('definition', { name: 'Loan tenor' })).toHaveTextContent('2 instalments, Monthly')
    expect(screen.getByRole('definition', { name: 'Loan status' })).toHaveTextContent('Active')
  })

  it('shows schedule lines with the closing balance from the schedule', async () => {
    mockAccount()
    renderAt(`/staff/loans/${LOAN_ID}/schedule`, 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByRole('columnheader', { name: 'Outstanding' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: formatMoney('70.00', 'NGN') })).toBeInTheDocument()
    expect(screen.getByText(`Principal ${formatMoney('40.00', 'NGN')}`)).toBeInTheDocument()
    expect(screen.getByText(`Interest ${formatMoney('10.00', 'NGN')}`)).toBeInTheDocument()
    expect(screen.queryByText(formatMoney('50.00', 'NGN'))).not.toBeInTheDocument()
    expect(screen.getAllByText('Not supplied').length).toBeGreaterThan(0)
  })

  it('shows pending, unknown, and reversed repayments', async () => {
    mockAccount()
    renderAt(`/staff/loans/${LOAN_ID}/history`, 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByRole('link', { name: 'RCPT-2' })).toBeInTheDocument()
    expect(screen.getByText('This repayment is pending. The loan balance changes only after the bank confirms the cash.')).toBeInTheDocument()
    expect(screen.getByText('The bank returned a payment status this screen does not recognise. It is not treated as posted.')).toBeInTheDocument()
    expect(screen.getByText('This repayment was reversed. The reversal is a separate record, and the original figures stay visible.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'RCPT-4' })).toBeInTheDocument()
  })

  it('shows the outstanding balance and interest figures from the service', async () => {
    mockAccount()
    const balance = renderAt(`/staff/loans/${LOAN_ID}/balance`, 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Total outstanding' })).toHaveTextContent(formatMoney('999.99', 'NGN'))
    balance.unmount()
    renderAt(`/staff/loans/${LOAN_ID}/fees`, 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Contractual interest' })).toHaveTextContent(formatMoney('80.00', 'NGN'))
    expect(screen.getByRole('definition', { name: 'Interest paid' })).toHaveTextContent(formatMoney('50.00', 'NGN'))
  })

  it('does not let a viewer record or edit a repayment', async () => {
    mockAccount()
    mock.onGet(`/api/v1/repayments/${REPAYMENT_ID}`).reply(200, ok(sampleRepayment()))
    const repay = renderAt(`/staff/loans/${LOAN_ID}/repay`, 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByText(/do not have permission to record a repayment/i)).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Amount' })).not.toBeInTheDocument()
    repay.unmount()
    renderAt(`/staff/loans/${LOAN_ID}/repayments/${REPAYMENT_ID}`, 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByText(/Posted repayments cannot be edited/i)).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Amount' })).not.toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Principal' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: formatMoney('200.00', 'NGN') })).toBeInTheDocument()
  })

  it('reuses the repayment request key when the same collection is retried', async () => {
    const user = userEvent.setup()
    const keys: string[] = []
    mockAccount()
    mock.onPost('/api/v1/repayments').reply((config) => {
      const body = JSON.parse(config.data as string) as { amount: string; idempotencyKey: string }
      keys.push(`${body.amount}|${body.idempotencyKey}`)
      if (keys.length < 3) {
        return [500, { success: false, code: 'UPSTREAM', message: 'Core banking did not confirm the cash', errors: [] }]
      }
      return [200, ok(sampleRepayment())]
    })
    renderAt(`/staff/loans/${LOAN_ID}/repay`, 'STAFF', ['REPAYMENT_PROCESS'])
    const amount = await screen.findByLabelText('Amount')
    await user.type(amount, '250.00')
    const submit = screen.getByRole('button', { name: 'Record repayment' })
    await user.click(submit)
    await waitFor(() => expect(keys).toHaveLength(1))
    await user.click(submit)
    await waitFor(() => expect(keys).toHaveLength(2))
    expect(keys[0]?.split('|')[1]).toBe(keys[1]?.split('|')[1])
    await user.clear(amount)
    await user.type(amount, '300.00')
    await user.click(submit)
    await waitFor(() => expect(keys).toHaveLength(3))
    expect(keys[2]?.startsWith('300.00|')).toBe(true)
    expect(keys[2]?.split('|')[1]).not.toBe(keys[0]?.split('|')[1])
  })

  it('requests settlement for the quoted total', async () => {
    const user = userEvent.setup()
    let body: { amount?: string; idempotencyKey?: string } = {}
    mockAccount()
    mock.onPost(`/api/v1/loan-accounts/${LOAN_ID}/settlement-quote`).reply(200, ok({
      loanAccountId: LOAN_ID,
      valueDate: '2026-06-01',
      currencyCode: 'NGN',
      principal: '800.00',
      accruedInterest: '20.00',
      unearnedInterest: '0.00',
      fees: '5.00',
      penalties: '1.00',
      earlyFee: '10.00',
      interestCredit: '0.00',
      totalDue: '1000.15',
    }))
    mock.onPost(`/api/v1/loan-accounts/${LOAN_ID}/settle`).reply((config) => {
      body = JSON.parse(config.data as string) as { amount: string; idempotencyKey: string }
      return [200, ok(sampleRepayment({ settlement: true, amount: '1000.15' }))]
    })
    mock.onGet(`/api/v1/repayments/${REPAYMENT_ID}`).reply(200, ok(sampleRepayment({ settlement: true, amount: '1000.15' })))
    renderAt(`/staff/loans/${LOAN_ID}/settlement`, 'STAFF', ['REPAYMENT_PROCESS'])
    await user.click(await screen.findByRole('button', { name: 'Request quote' }))
    expect(await screen.findByRole('definition', { name: 'Total due' })).toHaveTextContent(formatMoney('1000.15', 'NGN'))
    expect(screen.queryByRole('textbox', { name: 'Amount' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Request settlement' }))
    await waitFor(() => expect(body.amount).toBe('1000.15'))
    expect(body.idempotencyKey).toMatch(/^[A-Za-z0-9._:-]{8,64}$/)
  })

  it('shows closure from the account status', async () => {
    mockAccount(sampleAccount({ status: 'CLOSED', closedAt: '2026-06-02T10:00:00Z', totalOutstanding: '0.00' }))
    renderAt(`/staff/loans/${LOAN_ID}/closure`, 'STAFF', ['REPAYMENT_VIEW'])
    expect(await screen.findByText('The loan account service records this account as closed.')).toBeInTheDocument()
    expect(screen.getByRole('definition', { name: 'Closure status' })).toHaveTextContent('Closed')
    expect(screen.getByRole('definition', { name: 'Total outstanding' })).toHaveTextContent(formatMoney('0.00', 'NGN'))
    expect(screen.queryByRole('button', { name: 'Close loan' })).not.toBeInTheDocument()
  })

  it('lets a customer read their own loan account', async () => {
    mockAccount()
    renderAt(`/customer/loans/${LOAN_ID}`, 'CUSTOMER', [])
    expect(await screen.findByRole('definition', { name: 'Loan account number' })).toHaveTextContent('LN-100')
    expect(screen.getByRole('definition', { name: 'Total outstanding' })).toHaveTextContent(formatMoney('999.99', 'NGN'))
  })
})
