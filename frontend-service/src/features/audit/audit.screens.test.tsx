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

const EVENT_ID = '77777777-7777-4777-8777-777777777777'

function ok<T>(data: T): ApiSuccess<T> {
  return { success: true, code: 'OK', message: 'Success', data, correlationId: 'cid', timestamp: '2026-12-15T00:00:00Z' }
}

function renderAt(path: string, permissions: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ status: 'authenticated', user: userFixture({ principalType: 'STAFF', permissions }) })}>
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

const event = {
  id: EVENT_ID,
  correlationId: 'cid-1',
  actorUserId: '6f1c0a3e-1c2b-4d5e-8f90-123456789abc',
  actor: 'chioma',
  actorRole: 'AUDITOR',
  action: 'LOAN_REPAYMENT_POSTED',
  module: 'LOAN_ACCOUNT',
  entityType: 'loan_account',
  entityId: '11111111-1111-4111-8111-111111111111',
  outcome: 'SUCCESS',
  ipAddress: '127.0.0.1',
  userAgent: 'test',
  chainSeq: 12,
  previousHash: 'abc',
  recordHash: 'def',
  occurredAt: '2026-12-15T10:00:00Z',
}

let mock: MockAdapter

describe('audit screens', () => {
  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('refuses the module without audit view', async () => {
    renderAt('/staff/audit', ['COMPLIANCE_VIEW'])
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
  })

  it('searches financial actions with the audit service filters', async () => {
    const user = userEvent.setup({ delay: null })
    mock.onGet('/api/v1/admin/audit-logs').reply(200, ok({ items: [event], page: 0, size: 25, total: 1, chainIntact: false }))
    renderAt('/staff/audit/financial', ['AUDIT_VIEW'])
    expect(await screen.findByText(/loan repayment posted/i)).toBeInTheDocument()
    expect(screen.getByText(/hash chain is not intact/i)).toBeInTheDocument()
    expect(screen.getByText(/read-only/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(mock.history.get.some((request) => request.params?.module === 'LOAN_ACCOUNT')).toBe(true)
    })
    await user.type(screen.getByLabelText('Action'), 'LOAN_REPAYMENT_POSTED')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => {
      expect(mock.history.get.some((request) => request.params?.action === 'LOAN_REPAYMENT_POSTED' && request.params?.module === 'LOAN_ACCOUNT')).toBe(true)
    })
  })

  it('shows one audit event without edit or delete', async () => {
    mock.onGet(`/api/v1/admin/audit-logs/${EVENT_ID}`).reply(200, ok(event))
    renderAt(`/staff/audit/events/${EVENT_ID}`, ['AUDIT_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Record hash' })).toHaveTextContent('def')
    expect(screen.getByText(/cannot be edited or deleted/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /delete|edit/i })).not.toBeInTheDocument()
    expect(mock.history.delete ?? []).toHaveLength(0)
    expect(mock.history.put ?? []).toHaveLength(0)
  })
})
