import { formatMoney } from '../../utils/money'
import type {
  AnalystRecommendation,
  AssessmentFacts,
  CalculationLine,
  CalculationSet,
  CreditAssessment,
  CreditResultSummary,
  CustomerProfile,
  DecimalValue,
  LoanApplicationDetail,
} from './types'

/** Formats values the credit service already calculated. Do not derive a new ratio, score, or decision here. */
export const PLATFORM_CURRENCY = 'NGN'

export type Figure = {
  label: string
  value: string
}

export type WorkflowStep = {
  label: string
  to: string
  complete: boolean
}

const RECOMMENDATIONS: readonly AnalystRecommendation[] = ['APPROVE', 'REJECT', 'REFER', 'REQUEST_INFORMATION']

export function isAnalystRecommendation(value: string): value is AnalystRecommendation {
  return RECOMMENDATIONS.some((item) => item === value)
}

export function decimalText(value: DecimalValue | undefined): string | null {
  if (value == null) {
    return null
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed.length === 0 ? null : trimmed
  }
  if (!Number.isFinite(value)) {
    return null
  }
  const raw = Object.is(value, -0) ? '0' : value.toString()
  if (!/e/i.test(raw)) {
    return raw
  }
  return value.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 })
}

export function moneyText(value: DecimalValue | undefined, currency = PLATFORM_CURRENCY): string {
  const text = decimalText(value)
  if (!text) {
    return 'Not supplied'
  }
  return formatMoney(text, currency)
}

export function ratioText(value: DecimalValue | undefined): string {
  return decimalText(value) ?? 'Not calculated'
}

export function scoreText(value: DecimalValue | undefined): string {
  return decimalText(value) ?? 'Not scored'
}

export function rateText(value: DecimalValue | undefined, defined: boolean | null | undefined): string {
  if (!defined) {
    return 'Not defined'
  }
  return ratioText(value)
}

export function yesNo(value: boolean | null | undefined): string {
  if (value == null) {
    return 'Not supplied'
  }
  return value ? 'Yes' : 'No'
}

export function textOr(value: string | number | null | undefined, fallback = 'Not supplied'): string {
  if (value == null) {
    return fallback
  }
  const text = String(value).trim()
  return text.length === 0 ? fallback : text
}

export function formatWhen(value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString()
}

export function labelFromKey(key: string): string {
  const spaced = key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim()
  if (spaced.length === 0) {
    return key
  }
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

export function calculationText(line: CalculationLine | null | undefined, kind: 'money' | 'ratio'): string {
  if (!line) {
    return 'Not returned'
  }
  if (line.unavailableReason) {
    return `Not calculated (${line.unavailableReason})`
  }
  if (line.output == null) {
    return 'Not calculated'
  }
  return kind === 'money' ? moneyText(line.output) : ratioText(line.output)
}

export function affordabilityText(calculations: CalculationSet | null | undefined): string {
  if (!calculations?.disposableIncome && !calculations?.dti) {
    return 'Not returned'
  }
  return `Disposable income ${calculationText(calculations.disposableIncome, 'money')}. Debt-to-income ${calculationText(calculations.dti, 'ratio')}.`
}

export function individualFigures(assessment: CreditAssessment): Figure[] {
  const facts = assessment.inputs
  return [
    { label: 'Monthly income', value: moneyText(facts?.monthlyGrossIncome) },
    { label: 'Net income', value: moneyText(facts?.netIncome) },
    { label: 'Monthly expenditure', value: moneyText(facts?.monthlyExpenses) },
    { label: 'Existing debt obligations', value: moneyText(facts?.existingLoanObligations) },
    { label: 'Disposable income', value: calculationText(assessment.calculations?.disposableIncome, 'money') },
    { label: 'Debt-to-income ratio', value: calculationText(assessment.calculations?.dti, 'ratio') },
    { label: 'Proposed instalment', value: moneyText(facts?.proposedMonthlyInstalment) },
    { label: 'Affordability result', value: affordabilityText(assessment.calculations) },
    { label: 'Credit score', value: scoreText(assessment.score) },
    { label: 'Risk category', value: textOr(assessment.riskCategory, 'Not classified') },
  ]
}

export function applicationIncomeFigures(application: LoanApplicationDetail | null): Figure[] {
  const financials = application?.individualFinancials
  if (!financials) {
    return []
  }
  return [
    { label: 'Monthly income on the application', value: moneyText(financials.monthlyIncome, application?.currencyCode ?? PLATFORM_CURRENCY) },
    { label: 'Other income on the application', value: moneyText(financials.otherIncome, application?.currencyCode ?? PLATFORM_CURRENCY) },
    { label: 'Monthly expenses on the application', value: moneyText(financials.monthlyExpenses, application?.currencyCode ?? PLATFORM_CURRENCY) },
    { label: 'Employment on the application', value: textOr(financials.employmentStatus) },
    { label: 'Employer on the application', value: textOr(financials.employerName) },
  ]
}

export function smeFigures(
  assessment: CreditAssessment,
  application: LoanApplicationDetail | null,
  customer: CustomerProfile | null,
): Figure[] {
  const facts = assessment.inputs
  const currency = application?.currencyCode ?? PLATFORM_CURRENCY
  return [
    { label: 'Annual turnover on the application', value: moneyText(application?.smeFinancials?.annualTurnover, currency) },
    { label: 'Annual turnover on the customer profile', value: moneyText(customer?.sme?.annualTurnover) },
    { label: 'Gross profit', value: 'Not returned by the credit service' },
    { label: 'Monthly revenue', value: moneyText(facts?.monthlyRevenue) },
    { label: 'Operating expenses', value: moneyText(facts?.operatingExpenses) },
    { label: 'Net operating cash flow', value: moneyText(facts?.netOperatingCashFlow) },
    { label: 'Existing debt', value: moneyText(facts?.existingLiabilities) },
    { label: 'Existing debt service', value: moneyText(facts?.existingDebtService) },
    { label: 'Proposed loan instalment', value: moneyText(facts?.proposedMonthlyInstalment) },
    { label: 'Debt service coverage ratio', value: calculationText(assessment.calculations?.dscr, 'ratio') },
    { label: 'Business cash flow on the application', value: moneyText(application?.smeFinancials?.monthlyCashFlow, currency) },
    { label: 'Credit risk classification', value: textOr(assessment.riskCategory, 'Not classified') },
  ]
}

export function latestResult(results: CreditResultSummary[] | null | undefined): CreditResultSummary | null {
  if (!results || results.length === 0) {
    return null
  }
  const stamped = results.filter((item) => item.evaluatedAt)
  const ordered = stamped.length > 0 ? stamped : results
  return [...ordered].sort((left, right) => String(left.evaluatedAt ?? '').localeCompare(String(right.evaluatedAt ?? ''))).at(-1) ?? null
}

function hasFinancialSnapshot(facts: AssessmentFacts | null): boolean {
  if (!facts) {
    return false
  }
  return [
    facts.monthlyGrossIncome,
    facts.netIncome,
    facts.monthlyExpenses,
    facts.existingLoanObligations,
    facts.monthlyRevenue,
    facts.operatingExpenses,
    facts.netOperatingCashFlow,
    facts.existingLiabilities,
  ].some((value) => value != null)
}

export function workflowSteps(input: {
  assessmentId: string
  applicationLoaded: boolean
  customerLoaded: boolean
  kycLoaded: boolean
  facts: AssessmentFacts | null
  bureauCount: number
  score: DecimalValue
  calculations: CalculationSet | null
  commentCount: number
  analystRecommendation: string | null
  manualReview: boolean
}): WorkflowStep[] {
  const base = `/staff/credit/assessments/${input.assessmentId}`
  const affordabilityReady =
    input.calculations?.dti?.output != null ||
    input.calculations?.disposableIncome?.output != null ||
    input.calculations?.dscr?.output != null
  return [
    { label: 'Retrieve submitted application', to: base, complete: input.applicationLoaded },
    { label: 'Review customer profile', to: `${base}/profile`, complete: input.customerLoaded },
    { label: 'Review KYC', to: `${base}/profile`, complete: input.kycLoaded },
    { label: 'Review financial information', to: `${base}/income`, complete: hasFinancialSnapshot(input.facts) },
    { label: 'Review bureau results', to: `${base}/bureau`, complete: input.bureauCount > 0 },
    { label: 'View automated scoring', to: `${base}/scoring`, complete: input.score != null },
    { label: 'Review affordability', to: `${base}/dti`, complete: affordabilityReady },
    { label: 'Record analyst comments', to: `${base}/decision`, complete: input.commentCount > 0 },
    { label: 'Submit recommendation', to: `${base}/decision`, complete: input.analystRecommendation != null },
    { label: 'Refer for manual review', to: `${base}/decision`, complete: input.manualReview },
  ]
}
