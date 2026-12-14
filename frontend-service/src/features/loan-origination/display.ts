import { moneyLabel, textOr, whenLabel, yesNo } from '../loan-products/display'
import { optionLabel as productOption, REPAYMENT_FREQUENCIES, SEGMENTS, TENURE_UNITS } from '../loan-products/labels'
import { EMPLOYMENT_STATUSES, optionLabel } from './labels'
import type { LoanApplication } from './types'

export type Fact = {
  label: string
  value: string
}

function tenure(application: LoanApplication): string {
  if (application.tenure == null) {
    return 'Not supplied'
  }
  const unit = productOption(TENURE_UNITS, application.tenureUnit).toLowerCase()
  return `${application.tenure} ${unit}`
}

export function applicationFacts(application: LoanApplication): Fact[] {
  const currency = application.currencyCode || 'NGN'
  return [
    { label: 'Reference', value: textOr(application.reference) },
    { label: 'Segment', value: productOption(SEGMENTS, application.customerSegment) },
    { label: 'Product', value: textOr(application.productName, textOr(application.productCode)) },
    { label: 'Amount', value: moneyLabel(application.amount, currency) },
    { label: 'Tenor', value: tenure(application) },
    { label: 'Repayment', value: productOption(REPAYMENT_FREQUENCIES, application.repaymentFrequency) },
    { label: 'Disbursement account', value: textOr(application.disbursementAccountMasked) },
    { label: 'Purpose', value: textOr(application.purpose) },
    { label: 'Channel', value: textOr(application.channel) },
    { label: 'Revision', value: textOr(application.revisionNumber) },
    { label: 'Submitted', value: whenLabel(application.submittedAt) },
    { label: 'Updated', value: whenLabel(application.updatedAt) },
  ]
}

export function financialFacts(application: LoanApplication): Fact[] {
  const currency = application.currencyCode || 'NGN'
  if (application.customerSegment === 'SME' && application.smeFinancials) {
    const business = application.smeFinancials
    return [
      { label: 'Annual turnover', value: moneyLabel(business.annualTurnover, currency) },
      { label: 'Monthly turnover', value: moneyLabel(business.monthlyTurnover, currency) },
      { label: 'Operating expenses', value: moneyLabel(business.operatingExpenses, currency) },
      { label: 'Monthly cash flow', value: moneyLabel(business.monthlyCashFlow, currency) },
      { label: 'Business liabilities', value: moneyLabel(business.businessLiabilities, currency) },
      { label: 'Authorised to borrow', value: yesNo(business.authorisedToBorrow) },
      { label: 'Authorised borrower', value: textOr(business.authorisedBorrowerName) },
      { label: 'Authorised limit', value: moneyLabel(business.authorisedBorrowingLimit, currency) },
    ]
  }
  const income = application.individualFinancials
  if (!income) {
    return []
  }
  return [
    { label: 'Monthly income', value: moneyLabel(income.monthlyIncome, currency) },
    { label: 'Other income', value: moneyLabel(income.otherIncome, currency) },
    { label: 'Monthly expenses', value: moneyLabel(income.monthlyExpenses, currency) },
    { label: 'Employment', value: optionLabel(EMPLOYMENT_STATUSES, income.employmentStatus) },
    { label: 'Employer', value: textOr(income.employerName) },
    { label: 'Job title', value: textOr(income.jobTitle) },
    { label: 'Employment started', value: textOr(income.employmentStartDate) },
  ]
}
