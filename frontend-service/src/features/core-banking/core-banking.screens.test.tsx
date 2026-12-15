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

const TX_ID = '99999999-9999-4999-8999-999999999999'
const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

function ok<T>(data: T): ApiSuccess<T> {
  return { success: true, code: 'OK', message: 'Success', data, correlationId: 'cid', timestamp: '2026-12-15T00:00:00Z' }
}

function renderAt(path: string, permissions: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ status: 'authenticated', user: userFixture({ permissions }) })}>
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

const transaction = {
  id: TX_ID,
  reference: 'CBT-1',
  idempotencyKey: 'key-1',
  kind: 'DISBURSEMENT',
  state: 'UNKNOWN',
  stage: 'SUBMITTED',
  applicationId: APPLICATION_ID,
  customerId: '22222222-2222-4222-8222-222222222222',
  amount: '1500.50',
  appliedAmount: null,
  currencyCode: 'NGN',
  providerReference: null,
  loanAccountReference: null,
  loanAttempt: 1,
  paymentAttempt: 0,
  lastError: 'Account 1234567890 timed out',
  createdAt: '2026-12-15T10:00:00Z',
  updatedAt: '2026-12-15T10:00:00Z',
  resolvedAt: null,
}

let mock: MockAdapter

describe('core banking screens', () => {
  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('shows adapter health returned by the service', async () => {
    mock.onGet('/api/v1/admin/integrations/core-banking/health').reply(200, ok({
      provider: 'configured-provider',
      status: 'UP',
      circuit: 'CLOSED',
      remoteCallsEnabled: false,
      pending: 1,
      unknown: 2,
      reconciliationRequired: 0,
      deadLetters: 0,
    }))
    renderAt('/staff/core-banking', ['INTEGRATION_VIEW'])
    expect(await screen.findByRole('heading', { name: 'Core banking' })).toBeInTheDocument()
    expect(await screen.findByRole('definition', { name: 'Provider' })).toHaveTextContent('configured-provider')
    expect(screen.getByRole('definition', { name: 'Remote calls enabled' })).toHaveTextContent('No')
    expect(screen.queryByRole('link', { name: 'Disburse' })).not.toBeInTheDocument()
  })

  it('filters transactions and keeps the amount as returned', async () => {
    const user = userEvent.setup({ delay: null })
    mock.onGet('/api/v1/admin/integrations/core-banking/transactions').reply(200, ok({
      items: [transaction],
      page: 0,
      size: 20,
      total: 1,
    }))
    renderAt('/staff/core-banking/transactions', ['REPORT_VIEW'])
    expect(await screen.findByRole('link', { name: 'CBT-1' })).toBeInTheDocument()
    expect(screen.getByRole('gridcell', { name: /1,500\.50/ })).toBeInTheDocument()
    await user.click(screen.getByLabelText('State'))
    await user.click(screen.getByRole('option', { name: 'Unknown' }))
    await user.click(screen.getByRole('button', { name: 'Apply filter' }))
    await waitFor(() => {
      expect(mock.history.get.some((request) => request.params?.state === 'UNKNOWN')).toBe(true)
    })
  })

  it('enquires without submitting the instruction again and hides the raw account number', async () => {
    const user = userEvent.setup({ delay: null })
    mock.onGet(`/api/v1/admin/integrations/core-banking/transactions/${TX_ID}`).reply(200, ok(transaction))
    mock.onPost(`/api/v1/admin/integrations/core-banking/transactions/${TX_ID}/enquiry`).reply(200, ok({ ...transaction, state: 'SUCCESSFUL' }))
    renderAt(`/staff/core-banking/transactions/${TX_ID}`, ['INTEGRATION_VIEW', 'INTEGRATION_OPERATE'])
    expect(await screen.findByRole('heading', { name: 'CBT-1' })).toBeInTheDocument()
    expect(screen.getByRole('definition', { name: 'Last error' })).toHaveTextContent('[redacted]')
    expect(screen.getByRole('definition', { name: 'Last error' })).not.toHaveTextContent('1234567890')
    await user.click(screen.getByRole('button', { name: 'Enquire' }))
    await waitFor(() => {
      expect(mock.history.post.some((request) => request.url?.endsWith('/enquiry'))).toBe(true)
    })
    expect(mock.history.post.some((request) => request.url?.includes('/disbursements'))).toBe(false)
    expect(await screen.findByText(/state is Successful/i)).toBeInTheDocument()
  })

  it('submits one disbursement after confirmation and keeps the idempotency key', async () => {
    const user = userEvent.setup({ delay: null })
    mock.onPost('/api/v1/admin/integrations/core-banking/disbursements').reply(202, ok(transaction))
    mock.onGet(`/api/v1/admin/integrations/core-banking/transactions/${TX_ID}`).reply(200, ok(transaction))
    renderAt('/staff/core-banking/disburse', ['LOAN_DISBURSE'])
    await user.type(screen.getByLabelText('Application id'), APPLICATION_ID)
    await user.type(screen.getByLabelText('Amount'), '1500.50')
    await user.click(screen.getByRole('button', { name: 'Review disbursement' }))
    expect(mock.history.post).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Submit disbursement' }))
    await waitFor(() => {
      expect(mock.history.post).toHaveLength(1)
    })
    const body = JSON.parse(mock.history.post[0]?.data as string) as { applicationId: string; amount: string; idempotencyKey: string }
    expect(body.applicationId).toBe(APPLICATION_ID)
    expect(body.amount).toBe('1500.50')
    expect(body.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i)
    expect(await screen.findByRole('heading', { name: 'CBT-1' })).toBeInTheDocument()
  })
})
