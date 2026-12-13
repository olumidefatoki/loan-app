import { describe, expect, it } from 'vitest'
import { individualFigures, latestResult, smeFigures } from './display'
import type { CreditAssessment, CreditResultSummary, CustomerProfile, LoanApplicationDetail } from './types'

const assessment: CreditAssessment = {
  id: '11111111-1111-4111-8111-111111111111',
  reference: 'CR-2026-0001',
  applicationId: '22222222-2222-4222-8222-222222222222',
  customerId: '33333333-3333-4333-8333-333333333333',
  productId: null,
  productVersionId: null,
  segment: 'SME',
  status: 'EVALUATED',
  decision: 'REFER',
  score: 640,
  riskCategory: 'MEDIUM',
  scoringModelId: null,
  scoringModelVersionId: null,
  policyVersion: '2026.1',
  inputs: {
    segment: 'SME',
    monthlyGrossIncome: 1000,
    netIncome: 200000,
    monthlyExpenses: 50000,
    existingLoanObligations: 20000,
    proposedMonthlyInstalment: 10000,
    bankAccountTurnover: null,
    employmentMonths: null,
    employmentStatus: null,
    repaymentHistory: null,
    monthlyRevenue: 150000,
    operatingExpenses: 40000,
    netOperatingCashFlow: 90000,
    existingLiabilities: 500000,
    existingDebtService: 25000,
    businessAgeMonths: 36,
    accountTurnover: null,
    businessSector: 'Trade',
    financialStatementsAvailable: true,
    financialStatementsAudited: false,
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
    dscr: {
      formula: 'DSCR_V1',
      expression: 'availableOperatingCashFlow / totalDebtService',
      inputs: { availableOperatingCashFlow: 90000, totalDebtService: 35000 },
      output: 2.5,
      unavailableReason: null,
    },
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
  revision: 1,
  createdAt: null,
  updatedAt: null,
}

const application: LoanApplicationDetail = {
  id: assessment.applicationId,
  reference: 'APP-1',
  customerId: assessment.customerId,
  customerSegment: 'SME',
  productName: 'Working capital',
  status: 'CREDIT_ASSESSMENT',
  amount: 500000,
  currencyCode: 'NGN',
  purpose: null,
  tenure: 12,
  tenureUnit: 'MONTHS',
  repaymentFrequency: 'MONTHLY',
  individualFinancials: null,
  smeFinancials: {
    annualTurnover: 900000,
    monthlyTurnover: 150000,
    operatingExpenses: 40000,
    monthlyCashFlow: 70000,
    businessLiabilities: 500000,
    authorisedToBorrow: true,
    authorisedBorrowerName: null,
    authorisedBorrowingLimit: null,
  },
  obligations: [],
  submittedAt: null,
}

const customer: CustomerProfile = {
  id: assessment.customerId,
  customerReference: 'CUS-1',
  customerType: 'SME',
  status: 'ACTIVE',
  displayName: 'Ada Stores',
  email: null,
  phoneNumber: null,
  kycStatus: 'VERIFIED',
  riskClassification: 'LOW',
  blacklisted: false,
  blacklistReason: null,
  complianceHold: false,
  complianceHoldReason: null,
  individual: null,
  sme: {
    registeredBusinessName: 'Ada Stores',
    tradingName: null,
    businessType: null,
    businessSector: 'Trade',
    annualTurnover: 900000,
    monthlyRevenue: 150000,
    operatingExpenses: 40000,
  },
}

function figure(label: string, figures: { label: string; value: string }[]): string {
  return figures.find((item) => item.label === label)?.value ?? ''
}

describe('credit result display', () => {
  it('shows the service debt-to-income result instead of dividing the inputs', () => {
    const figures = individualFigures(assessment)
    expect(figure('Debt-to-income ratio', figures)).toBe('0.42')
    expect(figure('Debt-to-income ratio', figures)).not.toBe('0.1')
  })

  it('shows the stored disposable income instead of subtracting the inputs', () => {
    const value = figure('Disposable income', individualFigures(assessment))
    expect(value).toContain('80,000')
    expect(value).not.toContain('120,000')
  })

  it('shows stored SME turnover and does not invent gross profit or annualise revenue', () => {
    const figures = smeFigures(assessment, application, customer)
    const combined = figures.map((item) => item.value).join(' ')
    expect(figure('Annual turnover on the application', figures)).toContain('900,000')
    expect(figure('Gross profit', figures)).toBe('Not returned by the credit service')
    expect(figure('Debt service coverage ratio', figures)).toBe('2.5')
    expect(combined).not.toContain('1,800,000')
    expect(combined).not.toContain('110,000')
  })

  it('keeps the latest stored evaluation without averaging scores', () => {
    const results: CreditResultSummary[] = [
      {
        id: 'early',
        modelId: null,
        modelVersionId: null,
        policyVersion: '2026.1',
        score: 610,
        riskCategory: 'HIGH',
        decision: 'REFER',
        explanation: 'Earlier',
        evaluatedAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'later',
        modelId: null,
        modelVersionId: null,
        policyVersion: '2026.1',
        score: 640,
        riskCategory: 'MEDIUM',
        decision: 'REFER',
        explanation: 'Latest',
        evaluatedAt: '2026-02-01T00:00:00Z',
      },
    ]
    expect(latestResult(results)?.score).toBe(640)
    expect(latestResult(results)?.score).not.toBe(625)
  })
})
