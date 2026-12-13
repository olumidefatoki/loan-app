import { ThemeProvider } from '@mui/material'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MockAdapter from 'axios-mock-adapter'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { api } from '../../services/apiClient'
import { theme } from '../../theme/theme'
import { authValue, userFixture } from '../../tests/fixtures'
import type { ApiSuccess } from '../../types/api'
import { AppRoutes } from '../../app/routes'
import { AuthStateProvider } from '../authentication/components/AuthStateProvider'
import type { CreditAssessment, CreditReport, CreditRule, LoanApplicationDetail } from './types'

const ASSESSMENT_ID = '11111111-1111-4111-8111-111111111111'
const APPLICATION_ID = '22222222-2222-4222-8222-222222222222'
const CUSTOMER_ID = '33333333-3333-4333-8333-333333333333'

function ok<T>(data: T): ApiSuccess<T> {
  return {
    success: true,
    code: 'OK',
    message: 'Success',
    data,
    correlationId: 'cid',
    timestamp: '2026-12-13T00:00:00Z',
  }
}

function assessment(): CreditAssessment {
  return {
    id: ASSESSMENT_ID,
    reference: 'CR-2026-0001',
    applicationId: APPLICATION_ID,
    customerId: CUSTOMER_ID,
    productId: null,
    productVersionId: null,
    segment: 'INDIVIDUAL',
    status: 'EVALUATED',
    decision: 'REFER',
    score: 640,
    riskCategory: 'MEDIUM',
    scoringModelId: null,
    scoringModelVersionId: null,
    policyVersion: '2026.1',
    inputs: {
      segment: 'INDIVIDUAL',
      monthlyGrossIncome: 1000,
      netIncome: 200000,
      monthlyExpenses: 50000,
      existingLoanObligations: 20000,
      proposedMonthlyInstalment: 10000,
      bankAccountTurnover: null,
      employmentMonths: 18,
      employmentStatus: 'EMPLOYED',
      repaymentHistory: null,
      monthlyRevenue: 150000,
      operatingExpenses: 40000,
      netOperatingCashFlow: 90000,
      existingLiabilities: 500000,
      existingDebtService: 25000,
      businessAgeMonths: null,
      accountTurnover: null,
      businessSector: null,
      financialStatementsAvailable: null,
      financialStatementsAudited: null,
      eligibleCollateralValue: null,
      totalSecuredExposure: null,
    },
    calculations: {
      dti: {
        formula: 'DTI_V1',
        expression: 'monthlyDebtObligations / monthlyGrossIncome',
        inputs: { monthlyDebtObligations: 100, monthlyGrossIncome: 1000 },
        output: 0.42,
        unavailableReason: null,
      },
      dscr: null,
      collateralCoverage: null,
      disposableIncome: {
        formula: 'DISPOSABLE_INCOME_V1',
        expression: 'netIncome - monthlyExpenses - monthlyDebtObligations',
        inputs: { netIncome: 200000, monthlyExpenses: 50000, monthlyDebtObligations: 30000 },
        output: 80000,
        unavailableReason: null,
      },
    },
    reasons: [],
    analystRecommendation: null,
    analystJustification: null,
    assignedTo: null,
    revision: 2,
    createdAt: null,
    updatedAt: null,
  }
}

function report(): CreditReport {
  return {
    assessment: assessment(),
    components: [],
    results: [],
    bureauChecks: [],
    comments: [],
    exceptions: [],
  }
}

function application(): LoanApplicationDetail {
  return {
    id: APPLICATION_ID,
    reference: 'APP-9',
    customerId: CUSTOMER_ID,
    customerSegment: 'SME',
    productName: 'Working capital',
    status: 'CREDIT_ASSESSMENT',
    amount: 500000,
    currencyCode: 'NGN',
    purpose: 'Stock',
    tenure: 12,
    tenureUnit: 'MONTHS',
    repaymentFrequency: 'MONTHLY',
    individualFinancials: null,
    smeFinancials: {
      annualTurnover: 900000,
      monthlyTurnover: null,
      operatingExpenses: 40000,
      monthlyCashFlow: 70000,
      businessLiabilities: null,
      authorisedToBorrow: null,
      authorisedBorrowerName: null,
      authorisedBorrowingLimit: null,
    },
    obligations: [],
    submittedAt: '2026-12-01T00:00:00Z',
  }
}

function renderStaff(path: string, permissions: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <ThemeProvider theme={theme}>
          <AuthStateProvider
            value={authValue({
              status: 'authenticated',
              user: userFixture({ permissions, roles: ['CREDIT_ANALYST'] }),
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

describe('credit assessment screens', () => {
  let mock: MockAdapter

  beforeEach(() => {
    mock = new MockAdapter(api)
  })

  afterEach(() => {
    mock.restore()
  })

  function mockAssessment() {
    mock.onGet(`/api/v1/credit-assessments/${ASSESSMENT_ID}`).reply(200, ok(assessment()))
    mock.onGet(`/api/v1/credit-assessments/${ASSESSMENT_ID}/report`).reply(200, ok(report()))
    mock.onGet(`/api/v1/loan-applications/${APPLICATION_ID}`).reply(200, ok(application()))
    mock.onGet(`/api/v1/customers/${CUSTOMER_ID}`).reply(200, ok({
      id: CUSTOMER_ID,
      customerReference: 'CUS-1',
      customerType: 'INDIVIDUAL',
      status: 'ACTIVE',
      displayName: 'Chioma Adeyemi',
      kycStatus: 'VERIFIED',
      riskClassification: 'LOW',
      blacklisted: false,
      complianceHold: false,
      individual: null,
      sme: null,
    }))
    mock.onGet(`/api/v1/customers/${CUSTOMER_ID}/kyc`).reply(200, ok({
      customerId: CUSTOMER_ID,
      kycStatus: 'VERIFIED',
      complianceHold: false,
      disbursementAllowed: true,
      checks: [],
      reviewCases: [],
    }))
  }

  it('lists an assigned assessment with the service decision', async () => {
    mock.onGet('/api/v1/admin/credit-assessments/queue').reply(200, ok({
      items: [
        {
          id: ASSESSMENT_ID,
          reference: 'CR-2026-0001',
          applicationId: APPLICATION_ID,
          customerId: CUSTOMER_ID,
          customerName: 'Chioma Adeyemi',
          segment: 'INDIVIDUAL',
          status: 'REFERRED',
          decision: 'REFER',
          score: 640,
          riskCategory: 'MEDIUM',
          assignedTo: null,
          updatedAt: '2026-12-12T08:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      total: 1,
    }))
    renderStaff('/staff/credit/queue', ['CREDIT_ASSESSMENT_VIEW', 'CREDIT_ASSESSMENT_RUN'])
    expect(await screen.findByRole('columnheader', { name: 'Service decision' })).toBeInTheDocument()
    expect(await screen.findByText('Chioma Adeyemi')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'CR-2026-0001' })).toHaveAttribute(
      'href',
      `/staff/credit/assessments/${ASSESSMENT_ID}`,
    )
  })

  it('shows the service debt-to-income result on the analysis screen', async () => {
    mockAssessment()
    renderStaff(`/staff/credit/assessments/${ASSESSMENT_ID}/dti`, ['CREDIT_ASSESSMENT_VIEW'])
    const ratio = await screen.findByRole('definition', { name: 'Debt-to-income ratio' })
    expect(ratio).toHaveTextContent('0.42')
    expect(ratio).not.toHaveTextContent('0.1')
    const disposable = screen.getByRole('definition', { name: 'Disposable income' })
    expect(disposable).toHaveTextContent('80,000')
    expect(disposable).not.toHaveTextContent('120,000')
    expect(screen.getByText('Automated result')).toBeInTheDocument()
  })

  it('keeps gross profit unset when the service does not return it', async () => {
    mockAssessment()
    renderStaff(`/staff/credit/assessments/${ASSESSMENT_ID}/sme`, ['CREDIT_ASSESSMENT_VIEW'])
    expect(await screen.findByRole('definition', { name: 'Gross profit' })).toHaveTextContent(
      'Not returned by the credit service',
    )
    expect(await screen.findByRole('definition', { name: 'Annual turnover on the application' })).toHaveTextContent('900,000')
    expect(screen.queryByText(/1,800,000/)).not.toBeInTheDocument()
  })

  it('records an analyst recommendation without sending a score', async () => {
    mockAssessment()
    let recommendation: Record<string, unknown> | null = null
    let comment: Record<string, unknown> | null = null
    mock.onPost(`/api/v1/credit-assessments/${ASSESSMENT_ID}/comments`).reply((config) => {
      comment = JSON.parse(config.data as string) as Record<string, unknown>
      return [201, ok({ id: '55555555-5555-4555-8555-555555555555', authorId: null, comment: comment.comment, createdAt: '2026-12-13T00:00:00Z' })]
    })
    mock.onPost(`/api/v1/credit-assessments/${ASSESSMENT_ID}/recommend`).reply((config) => {
      recommendation = JSON.parse(config.data as string) as Record<string, unknown>
      return [200, ok({ ...assessment(), analystRecommendation: 'REFER', analystJustification: recommendation.justification })]
    })
    const user = userEvent.setup()
    renderStaff(`/staff/credit/assessments/${ASSESSMENT_ID}/decision`, ['CREDIT_ASSESSMENT_RUN'])
    await user.type(await screen.findByLabelText('Comment'), 'Income documents were reviewed.')
    await user.click(screen.getByRole('button', { name: 'Save comment' }))
    await waitFor(() => {
      expect(comment).toEqual({ comment: 'Income documents were reviewed.' })
    })
    await user.click(screen.getByLabelText('Recommendation'))
    await user.click(screen.getByRole('option', { name: 'Refer for manual review' }))
    await user.type(screen.getByLabelText('Justification'), 'Refer this file for a second officer.')
    await user.click(screen.getByRole('button', { name: 'Submit recommendation' }))
    await waitFor(() => {
      expect(recommendation).toEqual({
        recommendation: 'REFER',
        justification: 'Refer this file for a second officer.',
      })
    })
    expect(recommendation).not.toHaveProperty('score')
    expect(comment).not.toHaveProperty('score')
  })

  it('lets a reviewer read the decision without recording one', async () => {
    mockAssessment()
    renderStaff(`/staff/credit/assessments/${ASSESSMENT_ID}/decision`, ['CREDIT_ASSESSMENT_VIEW'])
    expect(await screen.findByText(/Recording comments and recommendations requires permission/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Justification')).not.toBeInTheDocument()
    expect(screen.getByText('Automated result')).toBeInTheDocument()
    expect(screen.getByText('Analyst decision')).toBeInTheDocument()
  })

  it('hides scoring configuration from analysts who cannot manage policy', async () => {
    renderStaff('/staff/credit/configuration', ['CREDIT_ASSESSMENT_VIEW', 'CREDIT_ASSESSMENT_RUN'])
    expect(await screen.findByRole('heading', { name: 'You do not have access' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Deactivate' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Activate draft' })).not.toBeInTheDocument()
  })

  it('deactivates a scoring rule only as a policy change', async () => {
    const rule: CreditRule = {
      id: '44444444-4444-4444-8444-444444444444',
      code: 'DTI_MAX',
      name: 'Maximum debt-to-income',
      description: 'Refers when debt-to-income is above the threshold.',
      segment: 'INDIVIDUAL',
      productId: null,
      ruleType: 'DTI_MAX',
      mandatory: false,
      exceptionAllowed: true,
      threshold: 0.4,
      failureOutcome: 'REFER',
      policyVersion: '2026.1',
      active: true,
    }
    mock.onGet('/api/v1/admin/credit-scoring/rules').reply(200, ok([rule]))
    mock.onGet('/api/v1/admin/credit-scoring/models').reply(200, ok([]))
    let body: Record<string, unknown> | null = null
    mock.onPut(`/api/v1/admin/credit-scoring/rules/${rule.id}`).reply((config) => {
      body = JSON.parse(config.data as string) as Record<string, unknown>
      return [200, ok({ ...rule, active: false })]
    })
    const user = userEvent.setup()
    renderStaff('/staff/credit/configuration', ['CREDIT_POLICY_MANAGE'])
    expect(await screen.findByRole('cell', { name: 'Maximum debt-to-income' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Deactivate' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }))
    expect(body).toMatchObject({ code: 'DTI_MAX', active: false, threshold: 0.4 })
    expect(body).not.toHaveProperty('score')
  })
})
