import { formatMoney } from '../../utils/money'
import { asDecimal } from './decimals'
import { labelOf } from './labels'
import type { DecimalValue, LoanOffer, OfferTerms, ScheduleItem } from './types'
import { scheduleBounds } from './workflow'

export type Figure = {
  label: string
  value: string
}

export type ScheduleState = 'ready' | 'loading' | 'error'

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

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  if (!match) {
    return value
  }
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeZone: 'UTC' }).format(date)
}

export function moneyText(value: DecimalValue | undefined, currency = 'NGN'): string {
  const text = asDecimal(value)
  if (!text) {
    return 'Not supplied'
  }
  return formatMoney(text, currency)
}

export function rateText(value: DecimalValue | undefined): string {
  const text = asDecimal(value)
  if (!text) {
    return 'Not supplied'
  }
  return `${text}%`
}

export function tenorText(tenure: number | null | undefined, unit: string | null | undefined): string {
  if (tenure == null) {
    return 'Not supplied'
  }
  return unit ? `${tenure} ${labelOf(unit)}` : String(tenure)
}

function applicableFees(terms: OfferTerms | null, currency: string): string {
  const fees = terms?.fees ?? []
  if (fees.length > 0) {
    return fees
      .map((fee) => {
        const name = textOr(fee.name ?? fee.type, 'Fee')
        return `${name} ${moneyText(fee.charged, currency)}`
      })
      .join('; ')
  }
  const parts: string[] = []
  if (asDecimal(terms?.processingFees)) {
    parts.push(`Processing ${moneyText(terms?.processingFees, currency)}`)
  }
  if (asDecimal(terms?.otherFees)) {
    parts.push(`Other ${moneyText(terms?.otherFees, currency)}`)
  }
  return parts.length > 0 ? parts.join('; ') : 'Not supplied'
}

function repaymentDate(value: string | null, state: ScheduleState): string {
  if (state === 'loading') {
    return 'Loading'
  }
  if (state === 'error') {
    return 'The schedule could not be loaded'
  }
  return formatDate(value)
}

/** Offer figures use the offer and schedule payloads. Interest and fees are not recalculated here. */
export function termFigures(offer: LoanOffer, schedule: readonly ScheduleItem[], scheduleState: ScheduleState = 'ready'): Figure[] {
  const terms = offer.terms
  const currency = terms?.currencyCode || 'NGN'
  const bounds = scheduleBounds(schedule)
  return [
    { label: 'Customer name', value: textOr(offer.customerName) },
    { label: 'Loan reference', value: textOr(offer.reference) },
    { label: 'Approved principal', value: moneyText(terms?.principal, currency) },
    { label: 'Interest rate', value: rateText(terms?.interestRate) },
    { label: 'Interest method', value: labelOf(terms?.interestMethod) },
    { label: 'Tenor', value: tenorText(terms?.tenure, terms?.tenureUnit) },
    { label: 'Repayment frequency', value: labelOf(terms?.repaymentFrequency) },
    { label: 'Instalment amount', value: moneyText(terms?.instalmentAmount, currency) },
    { label: 'Total interest', value: moneyText(terms?.totalInterest, currency) },
    { label: 'Applicable fees', value: applicableFees(terms, currency) },
    { label: 'Total repayment', value: moneyText(terms?.totalRepayment, currency) },
    { label: 'First repayment date', value: repaymentDate(bounds.first, scheduleState) },
    { label: 'Final repayment date', value: repaymentDate(bounds.last, scheduleState) },
    { label: 'Offer expiry date', value: formatWhen(offer.expiresAt) },
  ]
}

export function summaryFigures(offer: LoanOffer, schedule: readonly ScheduleItem[], scheduleState: ScheduleState = 'ready'): Figure[] {
  const terms = offer.terms
  const currency = terms?.currencyCode || 'NGN'
  const bounds = scheduleBounds(schedule)
  return [
    { label: 'Status', value: labelOf(offer.status) },
    { label: 'Product', value: textOr(terms?.productName) },
    { label: 'Approved principal', value: moneyText(terms?.principal, currency) },
    { label: 'Instalment amount', value: moneyText(terms?.instalmentAmount, currency) },
    { label: 'Total interest', value: moneyText(terms?.totalInterest, currency) },
    { label: 'Taxes', value: moneyText(terms?.taxes, currency) },
    { label: 'Total repayment', value: moneyText(terms?.totalRepayment, currency) },
    { label: 'Net disbursement', value: moneyText(terms?.netDisbursement, currency) },
    { label: 'First repayment date', value: repaymentDate(bounds.first, scheduleState) },
    { label: 'Final repayment date', value: repaymentDate(bounds.last, scheduleState) },
    { label: 'Offer expiry date', value: formatWhen(offer.expiresAt) },
    { label: 'Offer version', value: textOr(offer.offerVersion) },
    { label: 'Engine version', value: textOr(offer.engineVersion) },
    { label: 'Calculation fingerprint', value: textOr(offer.calculationFingerprint) },
  ]
}
