import { ThemeProvider } from '@mui/material'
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

let mock: MockAdapter

describe('administration screens', () => {
  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('refuses administration without an administration permission', async () => {
    renderAt('/staff/administration', ['CUSTOMER_VIEW'])
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
  })

  it('hides configuration secrets and waits for a second administrator', async () => {
    const user = userEvent.setup()
    mock.onGet('/api/v1/admin/system-configurations').reply(200, ok({
      items: [
        { id: '88888888-8888-4888-8888-888888888888', key: 'integration.core.url', value: 'https://user:super-secret-value@core.example', description: 'Core', valueType: 'STRING', sensitive: false, masked: false },
        { id: '99999999-9999-4999-8999-999999999999', key: 'platform.name', value: 'Northwind', description: 'Name', valueType: 'STRING', sensitive: false, masked: false },
      ],
      page: 0,
      size: 50,
      total: 2,
    }))
    mock.onGet('/api/v1/admin/system-configurations/changes').reply(200, ok({ items: [], page: 0, size: 20, total: 0 }))
    mock.onGet('/api/v1/admin/feature-flags').reply(200, ok([]))
    mock.onPost('/api/v1/admin/system-configurations').reply(202, ok({ pending: true, configuration: null, change: { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', targetKey: 'platform.limit', sensitive: false }, featureFlag: null }))
    renderAt('/staff/administration/configuration', ['SYSTEM_CONFIGURE'])
    expect(await screen.findByText(/integration\.core\.url/)).toBeInTheDocument()
    expect(screen.getByText(/platform\.name/)).toBeInTheDocument()
    expect(screen.getByText(/Northwind/)).toBeInTheDocument()
    expect(screen.queryByText(/super-secret-value/)).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Key'), 'platform.limit')
    await user.type(screen.getByLabelText('Value'), '10')
    await user.click(screen.getByRole('button', { name: 'Save setting' }))
    expect(await screen.findByText(/waiting for a different administrator/i)).toBeInTheDocument()
  })

  it('lists branches and says departments are not stored', async () => {
    mock.onGet('/api/v1/admin/branches').reply(200, ok({
      items: [{ id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', code: 'LAG', name: 'Lagos Island', city: 'Lagos', state: 'Lagos', countryCode: 'NG', status: 'ACTIVE' }],
      page: 0,
      size: 50,
      total: 1,
    }))
    const branches = renderAt('/staff/administration/branches', ['SYSTEM_CONFIGURE'])
    expect(await screen.findByText(/Lagos Island/)).toBeInTheDocument()
    branches.unmount()
    renderAt('/staff/administration/departments', ['SYSTEM_CONFIGURE'])
    expect(await screen.findByText(/does not store departments/i)).toBeInTheDocument()
  })

  it('shows operational counts and integration health without credentials', async () => {
    mock.onGet('/api/v1/admin/operations/health').reply(200, ok({
      database: true,
      pendingNotifications: 2,
      deadNotifications: 0,
      openComplianceCases: 4,
      breachedComplaints: 1,
      pendingApprovals: 3,
    }))
    mock.onGet('/api/v1/admin/integrations/core-banking/health').reply(200, ok({
      provider: 'mock-core',
      status: 'UP',
      circuit: 'CLOSED',
      remoteCallsEnabled: false,
      pending: 1,
      unknown: 0,
      reconciliationRequired: 0,
      deadLetters: 0,
      apiKey: 'sk-live-secret',
      password: 'do-not-show',
    }))
    const activity = renderAt('/staff/administration/activity', ['OPERATIONS_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Open compliance cases' })).toHaveTextContent('4')
    expect(screen.getByRole('definition', { name: 'Pending approvals' })).toHaveTextContent('3')
    activity.unmount()
    renderAt('/staff/administration/integrations', ['INTEGRATION_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Provider' })).toHaveTextContent('mock-core')
    expect(screen.queryByText('sk-live-secret')).not.toBeInTheDocument()
    expect(screen.queryByText('do-not-show')).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/password|api key|secret/i)).not.toBeInTheDocument()
  })
})
