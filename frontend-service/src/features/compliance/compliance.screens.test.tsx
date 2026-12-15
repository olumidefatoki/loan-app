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

const CASE_ID = '22222222-2222-4222-8222-222222222222'
const CUSTOMER_ID = '33333333-3333-4333-8333-333333333333'
const ALERT_ID = '44444444-4444-4444-8444-444444444444'

function ok<T>(data: T): ApiSuccess<T> {
  return { success: true, code: 'OK', message: 'Success', data, correlationId: 'cid', timestamp: '2026-12-15T00:00:00Z' }
}

function renderAt(path: string, permissions: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme={theme}>
        <AuthStateProvider value={authValue({ status: 'authenticated', user: userFixture({ principalType: 'STAFF', permissions, fullName: 'Chioma Adeyemi' }) })}>
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
          </MemoryRouter>
        </AuthStateProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

function complianceCase(caseType = 'SANCTIONS') {
  return {
    id: CASE_ID,
    reference: 'CMP-100',
    customerId: CUSTOMER_ID,
    alertId: ALERT_ID,
    caseType,
    status: 'OPEN',
    riskClassification: 'HIGH',
    assigneeId: null,
    summary: 'Potential sanctions match',
    decision: null,
    evidenceRetainedUntil: null,
    openedAt: '2026-12-15T10:00:00Z',
  }
}

let mock: MockAdapter

describe('compliance screens', () => {
  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  it('refuses the module without compliance view', async () => {
    renderAt('/staff/compliance', ['CUSTOMER_VIEW'])
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
  })

  it('shows the alert and case totals returned by the service', async () => {
    mock.onGet('/api/v1/admin/compliance/alerts').reply(200, ok({
      items: [{ id: ALERT_ID, customerId: CUSTOMER_ID, alertType: 'AML', severity: 'HIGH', status: 'OPEN', summary: 'Cash activity', openedAt: '2026-12-15T10:00:00Z' }],
      page: 0,
      size: 10,
      total: 3,
    }))
    mock.onGet('/api/v1/admin/compliance/cases').reply(200, ok({
      items: [complianceCase('AML')],
      page: 0,
      size: 10,
      total: 2,
    }))
    renderAt('/staff/compliance', ['COMPLIANCE_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Alerts' })).toHaveTextContent('3')
    expect(screen.getByRole('definition', { name: 'Cases' })).toHaveTextContent('2')
    expect(screen.getByRole('link', { name: 'CMP-100' })).toBeInTheDocument()
  })

  it('keeps an investigation note and does not offer to delete it', async () => {
    const user = userEvent.setup()
    let activities: { id: string; activityType: string; note: string; actorName: string; createdAt: string }[] = []
    mock.onGet(`/api/v1/admin/compliance/cases/${CASE_ID}`).reply(() => [200, ok({ complianceCase: complianceCase(), activities })])
    mock.onPost(`/api/v1/admin/compliance/cases/${CASE_ID}/activities`).reply((config) => {
      const body = JSON.parse(config.data as string) as { note: string }
      activities = [{ id: '55555555-5555-4555-8555-555555555555', activityType: 'NOTE', note: body.note, actorName: 'Chioma Adeyemi', createdAt: '2026-12-15T11:00:00Z' }]
      return [200, ok(activities[0])]
    })
    renderAt(`/staff/compliance/cases/${CASE_ID}/notes`, ['COMPLIANCE_VIEW', 'COMPLIANCE_MANAGE'])
    expect(await screen.findByText('No investigation notes have been recorded.')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Investigation note'), 'Reviewed the name match')
    await user.click(screen.getByRole('button', { name: 'Record note' }))
    expect(await screen.findByText('Reviewed the name match')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument()
    expect(mock.history.delete ?? []).toHaveLength(0)
  })

  it('does not offer a sanctions decision before an investigation note', async () => {
    mock.onGet(`/api/v1/admin/compliance/cases/${CASE_ID}`).reply(200, ok({ complianceCase: complianceCase(), activities: [] }))
    renderAt(`/staff/compliance/cases/${CASE_ID}/resolution`, ['COMPLIANCE_VIEW', 'COMPLIANCE_DECIDE'])
    expect(await screen.findByText(/cannot be cleared or rejected without an investigation note/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Record decision' })).not.toBeInTheDocument()
  })

  it('masks customer contact details on the risk profile', async () => {
    mock.onGet(`/api/v1/admin/compliance/cases/${CASE_ID}`).reply(200, ok({ complianceCase: complianceCase('PEP'), activities: [] }))
    mock.onGet(`/api/v1/customers/${CUSTOMER_ID}`).reply(200, ok({
      id: CUSTOMER_ID,
      customerReference: 'CUS-9',
      displayName: 'Ada Okonkwo',
      email: 'ada.okonkwo@example.com',
      phoneNumber: '+2348012345678',
      kycStatus: 'VERIFIED',
      riskClassification: 'HIGH',
      complianceHold: true,
      complianceHoldReason: null,
      blacklisted: false,
      individual: { bvnMasked: '*******8901', ninMasked: '*******2211' },
      sme: null,
    }))
    mock.onGet(`/api/v1/customers/${CUSTOMER_ID}/screening`).reply(200, ok({
      customerId: CUSTOMER_ID,
      riskClassification: 'HIGH',
      riskScore: 75,
      results: [{ id: ALERT_ID, screeningType: 'PEP', outcome: 'MATCH', provider: 'screening-provider', detail: 'Name review', screenedAt: '2026-12-15T09:00:00Z' }],
    }))
    renderAt(`/staff/compliance/cases/${CASE_ID}/risk`, ['COMPLIANCE_VIEW', 'CUSTOMER_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Email' })).toHaveTextContent('a***@example.com')
    expect(screen.getByRole('definition', { name: 'Phone' })).toHaveTextContent('••••5678')
    expect(screen.getByRole('definition', { name: 'BVN' })).toHaveTextContent('*******8901')
    expect(screen.queryByText('ada.okonkwo@example.com')).not.toBeInTheDocument()
    expect(screen.queryByText('+2348012345678')).not.toBeInTheDocument()
  })

  it('does not open a case the bank refuses', async () => {
    mock.onGet(`/api/v1/admin/compliance/cases/${CASE_ID}`).reply(403, {
      success: false,
      code: 'FORBIDDEN',
      message: 'You cannot access this compliance case',
      errors: [],
      correlationId: 'cid',
      timestamp: '2026-12-15T00:00:00Z',
      path: '/api/v1/admin/compliance/cases',
    })
    renderAt(`/staff/compliance/cases/${CASE_ID}`, ['COMPLIANCE_VIEW'])
    expect(await screen.findByText('You cannot open this compliance case')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Assign officer' })).not.toBeInTheDocument()
  })
})
