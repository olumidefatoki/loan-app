import { ThemeProvider } from '@mui/material'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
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
import type { Approval } from './types'

const APPROVAL_ID = '11111111-1111-4111-8111-111111111111'
const APPLICATION_ID = '22222222-2222-4222-8222-222222222222'
const ACTOR_ID = '6f1c0a3e-1c2b-4d5e-8f90-123456789abc'
const OTHER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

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

function approval(overrides: Partial<Approval> = {}): Approval {
  return {
    id: APPROVAL_ID,
    reference: 'AP-2026-0008',
    applicationId: APPLICATION_ID,
    applicationRevision: 3,
    creditAssessmentId: null,
    creditResultId: null,
    matrixId: null,
    matrixVersionId: null,
    exceptionId: null,
    amount: '250000.00',
    currencyCode: 'NGN',
    stage: 'CREDIT_MANAGER',
    stageSequence: 2,
    status: 'PENDING',
    decision: null,
    decisionReason: null,
    automated: false,
    requestedBy: OTHER_ID,
    decidedBy: null,
    decidedAt: null,
    expiresAt: '2026-12-20T00:00:00Z',
    version: 3,
    createdAt: '2026-12-14T00:00:00Z',
    ...overrides,
  }
}

function renderStaff(path: string, permissions: string[], roles: string[] = ['CREDIT_MANAGER']) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <ThemeProvider theme={theme}>
          <AuthStateProvider
            value={authValue({
              status: 'authenticated',
              user: userFixture({ id: ACTOR_ID, permissions, roles }),
            })}
          >
            <MemoryRouter initialEntries={[path]}>
              <AppRoutes />
            </MemoryRouter>
          </AuthStateProvider>
        </ThemeProvider>
      </LocalizationProvider>
    </QueryClientProvider>,
  )
}

function mockApproval(record: Approval) {
  mock.onGet(`/api/v1/approvals/${APPROVAL_ID}`).reply(200, ok(record))
  mock.onGet(`/api/v1/approvals/${APPROVAL_ID}/history`).reply(200, ok([]))
  mock.onGet(`/api/v1/loan-applications/${APPLICATION_ID}`).reply(200, ok({
    id: APPLICATION_ID,
    reference: 'LN-8',
    customerId: null,
    productId: null,
    productName: 'Working capital',
    amount: '250000.00',
    currencyCode: 'NGN',
    tenure: 12,
    tenureUnit: 'MONTHS',
    repaymentFrequency: 'MONTHLY',
  }))
}

let mock: MockAdapter

describe('approval screens', () => {
  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('lists the approvals assigned by the service', async () => {
    mock.onGet('/api/v1/approvals/my-queue').reply(200, ok({
      items: [approval()],
      page: 0,
      size: 20,
      total: 1,
    }))
    renderStaff('/staff/approvals/queue', ['APPROVAL_VIEW', 'LOAN_APPROVE'])
    expect(await screen.findByRole('link', { name: 'AP-2026-0008' })).toHaveAttribute('href', `/staff/approvals/${APPROVAL_ID}`)
    expect(screen.getByText('Credit Manager')).toBeInTheDocument()
  })

  it('keeps the requester from approving their own request', async () => {
    mockApproval(approval({ requestedBy: ACTOR_ID }))
    renderStaff(`/staff/approvals/${APPROVAL_ID}/decision`, ['LOAN_APPROVE', 'LOAN_REJECT'])
    expect(await screen.findByText(/you cannot decide it/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit decision' })).not.toBeInTheDocument()
  })

  it('hides approval actions from a viewer who cannot decide', async () => {
    mockApproval(approval())
    renderStaff(`/staff/approvals/${APPROVAL_ID}/decision`, ['APPROVAL_VIEW'])
    expect(await screen.findByText(/does not include an approval action/i)).toBeInTheDocument()
    expect(screen.queryByLabelText('Comment')).not.toBeInTheDocument()
  })

  it('submits an approval comment and version to the approval service', async () => {
    mockApproval(approval())
    let body: Record<string, unknown> | null = null
    mock.onPost(`/api/v1/approvals/${APPROVAL_ID}/approve`).reply((config) => {
      body = JSON.parse(config.data as string) as Record<string, unknown>
      return [200, ok(approval({ status: 'APPROVED', decision: 'APPROVE', version: 4 }))]
    })
    const user = userEvent.setup()
    renderStaff(`/staff/approvals/${APPROVAL_ID}/decision`, ['LOAN_APPROVE'])
    await user.type(await screen.findByLabelText('Comment'), 'Facility and credit result are acceptable.')
    await user.click(screen.getByRole('button', { name: 'Submit decision' }))
    await waitFor(() => {
      expect(body).toEqual({ version: 3, reason: 'Facility and credit result are acceptable.' })
    })
    expect(await screen.findByText(/Status is now APPROVED/)).toBeInTheDocument()
  })

  it('reloads the approval when another decision wins the race', async () => {
    let version = 3
    mock.onGet(`/api/v1/approvals/${APPROVAL_ID}`).reply(() => [200, ok(approval({ version }))])
    mock.onGet(`/api/v1/approvals/${APPROVAL_ID}/history`).reply(200, ok([]))
    mock.onGet(`/api/v1/loan-applications/${APPLICATION_ID}`).reply(200, ok({ id: APPLICATION_ID, reference: 'LN-8' }))
    mock.onPost(`/api/v1/approvals/${APPROVAL_ID}/approve`).reply(() => {
      version = 4
      return [
        409,
        {
          success: false,
          code: 'CONFLICT',
          message: 'This approval was updated by another decision',
          errors: [],
          correlationId: 'cid',
          timestamp: '2026-12-14T00:00:00Z',
          path: `/api/v1/approvals/${APPROVAL_ID}/approve`,
        },
      ]
    })
    const user = userEvent.setup()
    renderStaff(`/staff/approvals/${APPROVAL_ID}/decision`, ['LOAN_APPROVE'])
    expect(await screen.findByRole('definition', { name: 'Service version' })).toHaveTextContent('3')
    await user.type(screen.getByLabelText('Comment'), 'Approve at this stage.')
    await user.click(screen.getByRole('button', { name: 'Submit decision' }))
    expect(await screen.findByText(/updated by another decision/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByRole('definition', { name: 'Service version' })).toHaveTextContent('4')
    })
  })

  it('keeps matrix configuration behind matrix management permission', async () => {
    renderStaff('/staff/approvals/matrices', ['LOAN_APPROVE', 'APPROVAL_VIEW'])
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
  })
})
