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

const COMPLAINT_ID = '88888888-8888-4888-8888-888888888888'

function ok<T>(data: T): ApiSuccess<T> {
  return { success: true, code: 'OK', message: 'Success', data, correlationId: 'cid', timestamp: '2026-12-15T00:00:00Z' }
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
              roles: principal === 'CUSTOMER' ? ['CUSTOMER'] : ['COMPLAINTS_OFFICER'],
              permissions,
              fullName: principal === 'CUSTOMER' ? 'Chioma Adeyemi' : 'Ada Okonkwo',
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

const complaint = {
  id: COMPLAINT_ID,
  reference: 'CMP-100',
  customerId: '22222222-2222-4222-8222-222222222222',
  branchId: '0f5b6c2a-7d4e-4f1a-9b3c-223344556677',
  category: 'SERVICE',
  status: 'OPEN',
  subject: 'Branch queue',
  assigneeId: null,
  slaDueAt: '2026-12-20T00:00:00Z',
  escalatedAt: null,
  resolvedAt: null,
  resolution: null,
  createdAt: '2026-12-15T10:00:00Z',
}

let mock: MockAdapter

describe('complaint screens', () => {
  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('lists complaints returned by the service and filters by status', async () => {
    const user = userEvent.setup({ delay: null })
    mock.onGet('/api/v1/complaints').reply(200, ok({ items: [complaint], page: 0, size: 20, total: 1 }))
    renderAt('/staff/complaints', 'STAFF', ['COMPLAINT_VIEW'])
    expect(await screen.findByRole('link', { name: 'CMP-100' })).toBeInTheDocument()
    await user.click(screen.getByLabelText('Status'))
    await user.click(screen.getByRole('option', { name: 'Open' }))
    await user.click(screen.getByRole('button', { name: 'Apply filter' }))
    await waitFor(() => {
      expect(mock.history.get.some((request) => request.params?.status === 'OPEN')).toBe(true)
    })
  })

  it('does not offer a management update without complaint management', async () => {
    mock.onGet(`/api/v1/complaints/${COMPLAINT_ID}`).reply(200, ok({ complaint, activities: [] }))
    renderAt(`/staff/complaints/${COMPLAINT_ID}`, 'STAFF', ['COMPLAINT_VIEW'])
    expect(await screen.findByRole('heading', { name: 'CMP-100' })).toBeInTheDocument()
    expect(screen.getByText(/complaint management is required/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save update' })).not.toBeInTheDocument()
  })

  it('submits a customer complaint to the complaints service', async () => {
    const user = userEvent.setup({ delay: null })
    mock.onPost('/api/v1/complaints').reply(200, ok({ ...complaint, id: COMPLAINT_ID }))
    mock.onGet(`/api/v1/complaints/${COMPLAINT_ID}`).reply(200, ok({ complaint, activities: [] }))
    renderAt('/customer/complaints/new', 'CUSTOMER', [])
    await user.type(screen.getByLabelText('Subject'), 'Branch queue')
    await user.type(screen.getByLabelText('Description'), 'The queue closed early')
    await user.click(screen.getByRole('button', { name: 'Submit complaint' }))
    await waitFor(() => {
      expect(mock.history.post).toHaveLength(1)
    })
    const body = JSON.parse(mock.history.post[0]?.data as string) as { category: string; subject: string; description: string }
    expect(body).toEqual({ category: 'SERVICE', subject: 'Branch queue', description: 'The queue closed early' })
    expect(await screen.findByRole('heading', { name: 'CMP-100' })).toBeInTheDocument()
  })

  it('shows the service error when a complaint is not visible', async () => {
    mock.onGet(`/api/v1/complaints/${COMPLAINT_ID}`).reply(404, {
      success: false,
      code: 'NOT_FOUND',
      message: 'Complaint was not found',
      errors: [],
    })
    renderAt(`/customer/complaints/${COMPLAINT_ID}`, 'CUSTOMER', [])
    expect(await screen.findByRole('heading', { name: 'The complaint could not be loaded' })).toBeInTheDocument()
    expect(screen.getByText('Complaint was not found')).toBeInTheDocument()
  })
})
