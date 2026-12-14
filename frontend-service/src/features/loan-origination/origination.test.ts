import { describe, expect, it } from 'vitest'
import { preserveApplicationJson } from './decimals'
import { createDraftPayload, payloadForStep, emptyApplicationForm } from './payload'
import { collectStepIssues, reviewIssues } from './validation'
import {
  applicationIsEditable,
  createSubmissionGuard,
  customerApplicationBlockers,
  financialsCaptured,
  informationRequestPayload,
  meetsCoverage,
  missingDocumentMessages,
  productFitsCustomer,
  productSecurity,
  progressOf,
  sumMoney,
} from './workflow'
import type { ApplicationConstraints, ApplicationFormValues } from './types'

const constraints: ApplicationConstraints = {
  segment: 'INDIVIDUAL',
  currencyCode: 'NGN',
  minimumAmount: '1000.00',
  maximumAmount: '500000.00',
  minimumTenure: 1,
  maximumTenure: 24,
  tenureUnit: 'MONTHS',
  repaymentFrequency: 'MONTHLY',
  guarantorRequired: false,
  minimumGuarantors: 0,
  collateralRules: [],
  secured: false,
}

function form(overrides: Partial<ApplicationFormValues> = {}): ApplicationFormValues {
  return { ...emptyApplicationForm(), ...overrides }
}

describe('loan origination rules', () => {
  it('keeps application amounts as exact decimal strings', () => {
    const parsed = preserveApplicationJson('{"amount":9007199254740993.25,"monthlyIncome":150000.50}') as {
      amount: string
      monthlyIncome: string
    }
    expect(parsed.amount).toBe('9007199254740993.25')
    expect(parsed.monthlyIncome).toBe('150000.50')
  })

  it('edits a draft or an open correction and leaves every other status alone', () => {
    expect(applicationIsEditable('DRAFT', false)).toBe(true)
    expect(applicationIsEditable('DOCUMENTS_PENDING', true)).toBe(true)
    expect(applicationIsEditable('DOCUMENTS_PENDING', false)).toBe(false)
    expect(applicationIsEditable('SUBMITTED', false)).toBe(false)
    expect(applicationIsEditable('APPROVED', false)).toBe(false)
  })

  it('explains why a customer cannot start an application', () => {
    expect(customerApplicationBlockers({ status: 'ACTIVE', kycStatus: 'VERIFIED', blacklisted: false, complianceHold: false })).toEqual([])
    expect(customerApplicationBlockers({ status: 'PENDING', kycStatus: 'REVIEW', blacklisted: true, complianceHold: false })).toEqual([
      'This customer is blocked by compliance and cannot apply.',
      'Only an active customer can apply.',
      'KYC must be verified before an application can be started.',
    ])
  })

  it('matches individual and SME products, including products offered to both', () => {
    expect(productFitsCustomer('BOTH', 'SME')).toBe(true)
    expect(productFitsCustomer('INDIVIDUAL', 'SME')).toBe(false)
    expect(productSecurity('SECURED', [])).toBe('secured')
    expect(productSecurity('UNSECURED', [{ mandatory: true }])).toBe('unsecured')
    expect(productSecurity('ASSET_FINANCING', [{ mandatory: true }])).toBe('secured')
  })

  it('names the product documents that are still missing', () => {
    expect(
      missingDocumentMessages([
        { documentCode: 'BANK_STATEMENT', documentName: 'Bank statement', required: true, uploaded: false, documentId: null },
        { documentCode: 'PASSPORT', documentName: 'Passport photograph', required: false, uploaded: false, documentId: null },
      ]),
    ).toEqual(['Bank statement is required'])
  })

  it('requests additional information only as a documents-pending correction', () => {
    expect(informationRequestPayload('  Need a bank statement  ')).toEqual({
      status: 'DOCUMENTS_PENDING',
      reason: 'Need a bank statement',
    })
  })

  it('ignores a second submission while the first is still in flight', () => {
    const guard = createSubmissionGuard()
    expect(guard.tryBegin()).toBe(true)
    expect(guard.tryBegin()).toBe(false)
    guard.release()
    expect(guard.tryBegin()).toBe(true)
  })

  it('checks secured coverage without converting money to floating point', () => {
    expect(sumMoney(['1000.50', '1.5'])).toBe('1002.00')
    expect(meetsCoverage('250000.00', '120.00', '300000.00')).toBe(true)
    expect(meetsCoverage('250000.00', '120.00', '299999.99')).toBe(false)
  })

  it('sends only the financial section that matches the customer', () => {
    const sme = payloadForStep(
      'financials',
      form({ annualTurnover: '4000000.00', authorisedToBorrow: true, authorisedBorrowerName: 'Ada Okonkwo' }),
      { ...constraints, segment: 'SME' },
    )
    expect(sme?.smeFinancials?.annualTurnover).toBe('4000000.00')
    expect(sme).not.toHaveProperty('individualFinancials')

    const individual = payloadForStep('financials', form({ monthlyIncome: '250000.00', employmentStatus: 'EMPLOYED' }), constraints)
    expect(individual?.individualFinancials?.monthlyIncome).toBe('250000.00')
    expect(individual).not.toHaveProperty('smeFinancials')
    expect(createDraftPayload({ productId: 'product-1' })).toEqual({ productId: 'product-1' })
    expect(createDraftPayload({ customerId: 'customer-1', productId: 'product-1' }).customerId).toBe('customer-1')
  })

  it('requires amount, tenor, and income before continuing an individual application', () => {
    expect(collectStepIssues('terms', form(), constraints, 'continue').map((issue) => issue.path)).toEqual(['amount', 'tenure'])
    expect(collectStepIssues('terms', form({ amount: '50.00', tenure: '12' }), constraints, 'continue')[0]?.message).toMatch(/between/)
    const income = collectStepIssues('financials', form(), constraints, 'continue')
    expect(income.some((issue) => issue.path === 'monthlyIncome')).toBe(true)
    expect(financialsCaptured('SME', { smeFinancials: { annualTurnover: '1.00', monthlyTurnover: null, operatingExpenses: '1.00', monthlyCashFlow: '1.00', businessLiabilities: '0.00', authorisedToBorrow: true, authorisedBorrowerName: 'Ada', authorisedBorrowingLimit: null } })).toBe(true)
  })

  it('resumes a draft at the first incomplete step and blocks review while a document is missing', () => {
    expect(
      progressOf({
        customerId: 'customer-1',
        productId: 'product-1',
        customerSegment: 'INDIVIDUAL',
        documents: [],
      }),
    ).toBe(2)
    const blockers = reviewIssues(
      form({
        amount: '250000.00',
        tenure: '12',
        purpose: 'Inventory',
        repaymentFrequency: 'MONTHLY',
        disbursementAccountId: 'account-1',
        monthlyIncome: '400000.00',
        monthlyExpenses: '120000.00',
        employmentStatus: 'UNEMPLOYED',
      }),
      constraints,
      [{ documentCode: 'BANK_STATEMENT', documentName: 'Bank statement', required: true, uploaded: false, documentId: null }],
    )
    expect(blockers).toContain('Bank statement is required')
  })
})
