import { ThemeProvider } from '@mui/material'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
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

const BRANCH = '0f5b6c2a-7d4e-4f1a-9b3c-223344556677'
const EXPORT_ID = '55555555-5555-4555-8555-555555555555'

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
      <LocalizationProvider dateAdapter={AdapterDayjs}>
      <ThemeProvider theme={theme}>
        <AuthStateProvider
          value={authValue({
            status: 'authenticated',
            user: userFixture({
              principalType: 'STAFF',
              permissions,
              roles: ['LOAN_OFFICER'],
              fullName: 'Chioma Adeyemi',
            }),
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

function definition(name: string): HTMLElement {
  return screen.getByRole('definition', { name })
}

let mock: MockAdapter

describe('reporting screens', () => {
  beforeEach(() => {
    mock = new MockAdapter(api)
    mock.onGet('/api/v1/loan-products').reply(200, ok({ items: [], page: 0, size: 100, total: 0 }))
  })

  afterEach(() => {
    mock.restore()
  })

  it('shows management figures from the reports and leaves customer counts blank', async () => {
    mock.onGet('/api/v1/reports/loan-portfolio').reply(200, ok({
      currency: 'NGN',
      totalDisbursements: '1500000.000000',
      outstandingPrincipal: '900000.000000',
      totalRepaymentCollections: '400000.000000',
      par30: '0.250000',
      defaultRate: '0.040000',
      collectionRate: '0.000000',
      collectionRateDefined: false,
      individualAndSme: [
        { code: 'INDIVIDUAL', name: 'Individual', loanCount: 8 },
        { code: 'SME', name: 'SME', loanCount: 2 },
      ],
      products: [{ code: 'PL', name: 'Personal', loanCount: 8 }],
      branches: [{ code: 'LAG', name: 'Lagos', loanCount: 10 }],
    }))
    mock.onGet('/api/v1/dashboard/operations').reply(200, ok({
      applications: { total: 20, pending: 5, approved: 9, rejected: 3 },
    }))

    renderAt('/staff/reports/executive', ['REPORT_VIEW'])

    expect(await screen.findByRole('definition', { name: 'Total customers' })).toHaveTextContent('Not supplied')
    expect(definition('Individual customers')).toHaveTextContent('Not supplied')
    expect(definition('SME customers')).toHaveTextContent('Not supplied')
    expect(definition('Individual loans')).toHaveTextContent('8')
    expect(definition('SME loans')).toHaveTextContent('2')
    expect(definition('Total disbursed amount')).toHaveTextContent('1,500,000')
    expect(definition('Outstanding loan portfolio')).toHaveTextContent('900,000')
    expect(definition('Total repayments')).toHaveTextContent('400,000')
    expect(definition('Portfolio at risk')).toHaveTextContent('0.250000')
    expect(definition('Default rate')).toHaveTextContent('0.040000')
    expect(definition('Collection recovery rate')).toHaveTextContent('Not defined')
    expect(definition('Total loan applications')).toHaveTextContent('20')
    expect(definition('Approved applications')).toHaveTextContent('9')
    expect(definition('Rejected applications')).toHaveTextContent('3')
    expect(definition('Pending applications')).toHaveTextContent('5')
    expect(screen.getByText(/not a month-by-month series/i)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Loan application funnel' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Product distribution' })).toBeInTheDocument()
    expect(screen.queryByText(/january/i)).not.toBeInTheDocument()
  })

  it('sends the displayed filters to the reporting service', async () => {
    mock.onGet('/api/v1/reports/loan-portfolio').reply(200, ok({ currency: 'NGN', products: [], branches: [], individualAndSme: [] }))
    mock.onGet('/api/v1/dashboard/operations').reply(200, ok({ applications: { total: 1, approved: 1, rejected: 0, pending: 0 } }))

    renderAt(
      `/staff/reports/executive?startDate=2026-01-01&endDate=2026-01-31&branchId=${BRANCH}&customerSegment=SME&loanStatus=ACTIVE&loanOfficerId=${BRANCH}`,
      ['REPORT_VIEW'],
    )

    await screen.findByRole('definition', { name: 'Total loan applications' })
    const portfolio = mock.history.get.find((request) => request.url === '/api/v1/reports/loan-portfolio')
    expect(portfolio?.params).toMatchObject({
      startDate: '2026-01-01',
      endDate: '2026-01-31',
      branchId: BRANCH,
      customerSegment: 'SME',
      loanStatus: 'ACTIVE',
      loanOfficerId: BRANCH,
    })
    expect(portfolio?.params.currency).toBeUndefined()
  })

  it('does not request a report for a branch outside the profile', async () => {
    renderAt('/staff/reports/executive?branchId=11111111-1111-4111-8111-111111111111', ['REPORT_VIEW'])
    expect(await screen.findByRole('alert')).toHaveTextContent(/outside the branches/i)
    expect(mock.history.get.some((request) => request.url === '/api/v1/reports/loan-portfolio')).toBe(false)
  })

  it('lets a loan officer open origination and blocks the financial report', async () => {
    mock.onGet('/api/v1/dashboard/operations').reply(200, ok({
      applications: { total: 4, approved: 1, rejected: 1, pending: 2 },
      disbursementPrincipal: '10.000000',
    }))
    const home = renderAt('/staff/reports', ['LOAN_APPLICATION_VIEW'])
    expect(await screen.findByRole('link', { name: /Loan origination/i })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Financial reports/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Executive dashboard/i })).not.toBeInTheDocument()
    home.unmount()

    renderAt('/staff/reports/financial', ['LOAN_APPLICATION_VIEW'])
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
  })

  it('shows an error when the portfolio report fails', async () => {
    mock.onGet('/api/v1/reports/loan-portfolio').reply(500, {
      success: false,
      code: 'INTERNAL',
      message: 'The portfolio report failed',
      errors: [],
      correlationId: 'cid',
      timestamp: '2026-12-15T00:00:00Z',
    })
    mock.onGet('/api/v1/dashboard/operations').reply(200, ok({ applications: {} }))
    renderAt('/staff/reports/executive', ['REPORT_VIEW'])
    expect(await screen.findByRole('alert')).toHaveTextContent(/portfolio report failed/i)
  })

  it('compares active and closed loans from separate outstanding reports', async () => {
    mock.onGet('/api/v1/reports/loan-portfolio').reply(200, ok({
      currency: 'NGN',
      totalRepaymentCollections: '5.000000',
      collectionRate: '0.500000',
      collectionRateDefined: true,
      products: [],
      branches: [],
      individualAndSme: [],
      securedAndUnsecured: [{ code: 'SECURED', name: 'Secured', loanCount: 3, outstandingPrincipal: '30.000000' }],
    }))
    mock.onGet('/api/v1/reports/outstanding').reply((config) => {
      const status = config.params?.loanStatus
      return [200, ok({
        count: status === 'ACTIVE' ? 4 : 1,
        subledger: status === 'ACTIVE' ? '40.000000' : '6.000000',
        generalLedger: '0.000000',
        variance: '0.000000',
      })]
    })
    mock.onGet('/api/v1/reports/delinquency').reply(200, ok({
      bucketCurrent: 2,
      bucket1To30: 1,
      overduePrincipal: '9.000000',
      lines: { lines: [], page: 0, size: 20, total: 0 },
    }))

    renderAt('/staff/reports/portfolio', ['REPORT_VIEW'])

    expect(await screen.findByRole('heading', { name: 'Active loans' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Closed loans' })).toBeInTheDocument()
    const counts = screen.getAllByRole('definition', { name: 'Count' })
    expect(counts[0]).toHaveTextContent('4')
    expect(counts[1]).toHaveTextContent('1')
    expect(screen.getByRole('cell', { name: 'Secured' })).toBeInTheDocument()
    expect(screen.getAllByRole('definition', { name: 'Collection recovery rate' })[0]).toHaveTextContent('0.500000')
  })

  it('tracks an asynchronous export and downloads it with the same filters', async () => {
    const user = userEvent.setup()
    mock.onPost('/api/v1/reports/exports').reply((config) => {
      const body = JSON.parse(config.data as string) as Record<string, string>
      expect(body).toMatchObject({
        report: 'DISBURSEMENTS',
        format: 'CSV',
        startDate: '2026-02-01',
        endDate: '2026-02-28',
        branchId: BRANCH,
        customerSegment: 'INDIVIDUAL',
      })
      expect(body.page).toBeUndefined()
      expect(body.currency).toBeUndefined()
      return [202, ok({
        id: EXPORT_ID,
        report: 'DISBURSEMENTS',
        format: 'CSV',
        status: 'PENDING',
        token: 'one-time-token',
        downloadPath: null,
      })]
    })
    mock.onGet(`/api/v1/reports/exports/${EXPORT_ID}`).reply(200, ok({
      id: EXPORT_ID,
      report: 'DISBURSEMENTS',
      format: 'CSV',
      status: 'READY',
      rowCount: 12,
      fileName: 'disbursements.csv',
      downloadPath: `/api/v1/reports/exports/${EXPORT_ID}/download`,
      token: null,
    }))
    mock.onGet(`/api/v1/reports/exports/${EXPORT_ID}/download`).reply(200, 'loan,amount')

    renderAt(
      `/staff/reports/exports?report=DISBURSEMENTS&startDate=2026-02-01&endDate=2026-02-28&branchId=${BRANCH}&customerSegment=INDIVIDUAL`,
      ['REPORT_EXPORT'],
    )

    await user.click(await screen.findByRole('button', { name: 'Request export' }))
    expect(await screen.findByText(/being prepared|ready to download/i)).toBeInTheDocument()
    const download = await screen.findByRole('button', { name: 'Download disbursements.csv' })
    await user.click(download)
    await waitFor(() => {
      expect(mock.history.get.some((request) => request.url === `/api/v1/reports/exports/${EXPORT_ID}/download`)).toBe(true)
    })
    const downloaded = mock.history.get.find((request) => request.url === `/api/v1/reports/exports/${EXPORT_ID}/download`)
    expect(downloaded?.params).toMatchObject({ token: 'one-time-token' })
  })
})
