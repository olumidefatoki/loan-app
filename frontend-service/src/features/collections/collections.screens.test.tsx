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

const CASE_ID = '22222222-2222-4222-8222-222222222222'
const LOAN_ID = '11111111-1111-4111-8111-111111111111'
const CUSTOMER_ID = '33333333-3333-4333-8333-333333333333'
const REQUEST_ID = '44444444-4444-4444-8444-444444444444'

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

function renderAt(path: string, permissions: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={theme}>
        <AuthStateProvider
          value={authValue({
            status: 'authenticated',
            user: userFixture({
              principalType: 'STAFF',
              permissions,
              roles: ['CREDIT_OFFICER'],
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

function definition(name: string): HTMLElement {
  return screen.getByRole('definition', { name })
}

let mock: MockAdapter

describe('collections screens', () => {
  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('shows reporting figures without recalculating portfolio at risk', async () => {
    mock.onGet('/api/v1/dashboard/collections').reply(200, ok({
      stockDate: '2026-12-15',
      overdueCount: 12,
      overduePrincipal: '450000.000000',
      par30: '0.250000',
      par60: '0.100000',
      par90: '0.040000',
      par30Principal: '100000.000000',
      par60Principal: '40000.000000',
      par90Principal: '16000.000000',
      par30Count: 4,
      par60Count: 2,
      par90Count: 1,
      collectionRate: '0.000000',
      collectionRateDefined: false,
      openCases: 7,
      recoveryAmount: '8000.000000',
      parRule: 'PAR uses the reporting book.',
    }))
    mock.onGet('/api/v1/reports/collections').reply(200, ok({
      asOfDate: '2026-12-15',
      promisesBroken: 3,
      promisesOpen: 1,
      promisesKept: 2,
      openCases: 7,
      escalatedCases: 1,
      recoveredAmount: '500.000000',
      collectionExposure: '900.000000',
      officers: [{ officerId: 'officer-1', activeCases: 4, recoveredAmount: '500.000000' }],
    }))
    mock.onGet('/api/v1/reports/par').reply(200, ok({
      asOfDate: '2026-12-15',
      par30: { ratio: '0.250000', outstandingPrincipal: '100000.000000', accounts: 4, thresholdDays: 30 },
      par60: { ratio: '0.100000', outstandingPrincipal: '40000.000000', accounts: 2, thresholdDays: 60 },
      par90: { ratio: '0.040000', outstandingPrincipal: '16000.000000', accounts: 1, thresholdDays: 90 },
    }))

    renderAt('/staff/collections', ['COLLECTION_VIEW'])

    expect(await screen.findByRole('definition', { name: 'Total overdue loans' })).toHaveTextContent('12')
    expect(definition('PAR 30')).toHaveTextContent('0.250000')
    expect(definition('PAR 60')).toHaveTextContent('0.100000')
    expect(definition('PAR 90')).toHaveTextContent('0.040000')
    expect(definition('Collection rate')).toHaveTextContent('Not defined')
    expect(definition('Collection recovery')).toHaveTextContent('8,000')
    expect(definition('Pending collection cases')).toHaveTextContent('7')
    expect(definition('Broken promises to pay')).toHaveTextContent('3')
    expect(screen.getByRole('cell', { name: 'officer-1' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '4' })).toBeInTheDocument()
    expect(mock.history.post ?? []).toHaveLength(0)
  })

  it('refuses the module when the role has no collections permission', async () => {
    renderAt('/staff/collections', ['CUSTOMER_VIEW'])
    expect(await screen.findByText('You do not have access')).toBeInTheDocument()
  })

  it('does not open a case the bank refuses', async () => {
    mock.onGet(`/api/v1/collections/cases/${CASE_ID}`).reply(403, {
      success: false,
      code: 'FORBIDDEN',
      message: 'You cannot access a collection case outside your branches',
      errors: [],
      correlationId: 'cid',
      timestamp: '2026-12-15T00:00:00Z',
      path: '/api/v1/collections/cases',
    })
    renderAt(`/staff/collections/cases/${CASE_ID}`, ['COLLECTION_VIEW'])
    expect(await screen.findByText('You cannot open this collection case')).toBeInTheDocument()
    expect(screen.queryByText('Assign officer')).not.toBeInTheDocument()
  })

  it('lists only the cases returned for the officer', async () => {
    mock.onGet('/api/v1/collections/cases').reply(200, ok({
      items: [{
        id: CASE_ID,
        reference: 'COL-1',
        loanAccountId: LOAN_ID,
        customerId: CUSTOMER_ID,
        branchId: null,
        status: 'ASSIGNED',
        bucket: 'DPD_31_60',
        daysPastDue: 40,
        overdueAmount: '2500.00',
        collectionExposure: '2500.00',
        missedInstalments: 2,
        openedOn: '2026-11-01',
        closedAt: null,
        closureOutcome: null,
        closureNote: null,
      }],
      page: 0,
      size: 25,
      total: 1,
    }))
    renderAt('/staff/collections/cases', ['COLLECTION_VIEW'])
    expect(await screen.findByRole('link', { name: 'COL-1' })).toBeInTheDocument()
    expect(screen.queryByText('COL-SECRET')).not.toBeInTheDocument()
  })

  it('keeps promise records read only for a viewer', async () => {
    mock.onGet(`/api/v1/collections/cases/${CASE_ID}`).reply(200, ok({
      collectionCase: {
        id: CASE_ID,
        reference: 'COL-1',
        loanAccountId: LOAN_ID,
        customerId: CUSTOMER_ID,
        status: 'IN_PROGRESS',
        bucket: 'DPD_31_60',
        daysPastDue: 40,
        overdueAmount: '2500.00',
        collectionExposure: '2500.00',
        missedInstalments: 2,
        openedOn: '2026-11-01',
      },
      assignments: [],
      activities: [],
      promises: [{
        id: '55555555-5555-4555-8555-555555555555',
        amount: '1500.00',
        promiseDate: '2026-12-20',
        status: 'BROKEN',
        note: 'Pay at the branch',
        createdAt: '2026-12-01T10:00:00Z',
        resolvedAt: '2026-12-21T10:00:00Z',
      }],
      escalations: [],
      recoveries: [],
    }))
    mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}`).reply(403, { success: false, code: 'FORBIDDEN', message: 'No loan', errors: [] })
    mock.onGet(`/api/v1/customers/${CUSTOMER_ID}`).reply(403, { success: false, code: 'FORBIDDEN', message: 'No customer', errors: [] })

    renderAt(`/staff/collections/cases/${CASE_ID}/promises`, ['COLLECTION_VIEW'])

    expect(await screen.findByText('Broken')).toBeInTheDocument()
    expect(screen.getByText('Pay at the branch')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /mark kept/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Register promise' })).not.toBeInTheDocument()
  })

  it('registers a promise without an id and without posting a repayment', async () => {
    const user = userEvent.setup()
    mock.onGet(`/api/v1/collections/cases/${CASE_ID}`).reply(200, ok({
      collectionCase: { id: CASE_ID, reference: 'COL-1', loanAccountId: LOAN_ID, customerId: CUSTOMER_ID, status: 'ASSIGNED' },
      assignments: [],
      activities: [],
      promises: [],
      escalations: [],
      recoveries: [],
    }))
    mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}`).reply(200, ok({ id: LOAN_ID, currencyCode: 'NGN', reference: 'LN-1', status: 'OVERDUE' }))
    mock.onGet(`/api/v1/customers/${CUSTOMER_ID}`).reply(200, ok({ id: CUSTOMER_ID, displayName: 'Ada' }))
    mock.onPost(`/api/v1/collections/cases/${CASE_ID}/promise-to-pay`).reply(200, ok({
      id: '55555555-5555-4555-8555-555555555555',
      amount: '1500.00',
      promiseDate: '2026-12-20',
      status: 'OPEN',
      note: 'Branch visit',
      createdAt: '2026-12-15T10:00:00Z',
      resolvedAt: null,
    }))

    renderAt(`/staff/collections/cases/${CASE_ID}/promises/new`, ['COLLECTION_MANAGE'])
    await screen.findByRole('button', { name: 'Register promise' })
    await user.type(screen.getByLabelText('Amount'), '1500.00')
    await user.type(screen.getByLabelText('Promise date'), '2026-12-20')
    await user.type(screen.getByLabelText('Note'), 'Branch visit')
    await user.click(screen.getByRole('button', { name: 'Register promise' }))

    await waitFor(() => expect(mock.history.post).toHaveLength(1))
    const body = JSON.parse(mock.history.post?.[0]?.data as string) as Record<string, unknown>
    expect(body).toEqual({ amount: '1500.00', promiseDate: '2026-12-20', note: 'Branch visit' })
    expect(body).not.toHaveProperty('id')
    expect(mock.history.post?.some((entry) => entry.url?.includes('/repayments'))).toBe(false)
  })

  it('hides restructuring approval from the officer who can only request it', async () => {
    mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}`).reply(200, ok({
      id: LOAN_ID,
      reference: 'LN-1',
      currencyCode: 'NGN',
      status: 'OVERDUE',
      outstandingPrincipal: '100.00',
      outstandingInterest: '10.00',
      outstandingFees: '0.00',
      outstandingPenalties: '0.00',
      totalOutstanding: '110.00',
    }))
    mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}/balance`).reply(200, ok({
      currencyCode: 'NGN',
      outstandingPrincipal: '100.00',
      totalOutstanding: '110.00',
    }))
    mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}/restructuring-history`).reply(200, ok([{
      id: REQUEST_ID,
      loanAccountId: LOAN_ID,
      type: 'TENOR_EXTENSION',
      status: 'REQUESTED',
      justification: 'Customer income fell after the last instalment.',
      daysPastDueAtRequest: 45,
      bucketAtRequest: 'DPD_31_60',
      overdueAtRequest: '2500.00',
    }]))

    renderAt(`/staff/collections/restructuring/${LOAN_ID}/approval`, ['COLLECTION_MANAGE'])
    expect(await screen.findByText('Your role does not include restructuring approval. The bank also rejects a decision by the officer who requested it.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve restructuring' })).not.toBeInTheDocument()
  })

  it('reads the previous schedule and does not post a new one', async () => {
    mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}`).reply(200, ok({ id: LOAN_ID, reference: 'LN-1', currencyCode: 'NGN', status: 'OVERDUE' }))
    mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}/balance`).reply(200, ok({ currencyCode: 'NGN' }))
    mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}/restructuring-history`).reply(200, ok([{
      id: REQUEST_ID,
      status: 'APPROVED',
      type: 'TENOR_EXTENSION',
      schedule: { previousVersion: 1, newVersion: 2, preserved: true },
    }]))
    mock.onGet(`/api/v1/loan-accounts/${LOAN_ID}/schedule`).reply((config) => {
      const version = config.params?.version
      const numberVersion = version == null ? 2 : Number(version)
      return [200, ok({
        loanAccountId: LOAN_ID,
        version: numberVersion,
        status: numberVersion === 2 ? 'CURRENT' : 'SUPERSEDED',
        reason: numberVersion === 1 ? 'Opening schedule' : 'Approved restructuring',
        lines: [{
          number: 1,
          dueDate: '2026-03-15',
          principalDue: '30.00',
          interestDue: '8.00',
          instalmentAmount: '38.00',
          closingBalance: '70.00',
          status: 'SCHEDULED',
        }],
      })]
    })

    renderAt(`/staff/collections/restructuring/${LOAN_ID}/schedule`, ['COLLECTION_VIEW', 'REPAYMENT_VIEW'])
    expect(await screen.findByText('Version 2')).toBeInTheDocument()
    expect(await screen.findByText('Version 1')).toBeInTheDocument()
    expect(screen.getByText('Opening schedule')).toBeInTheDocument()
    expect(mock.history.post ?? []).toHaveLength(0)
  })
})
