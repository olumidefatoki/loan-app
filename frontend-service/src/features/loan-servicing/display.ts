import { formatMoney } from '../../utils/money'
import { asDecimal } from './decimals'
import { labelOf } from './labels'
import type { Balance, DecimalValue, LoanAccount, Schedule, ScheduleLine, ServicingCustomer, SettlementQuote } from './types'
import { nextUnpaidInstalment } from './workflow'

export type Figure = {
  label: string
  value: string
}

export type ScheduleState = 'ready' | 'loading' | 'error'

export function textOr(value: string | number | boolean | null | undefined, fallback = 'Not supplied'): string {
  if (value == null) {
    return fallback
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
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
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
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

export function moneyText(value: DecimalValue | undefined, currency: string | null | undefined): string {
  const text = asDecimal(value)
  if (!text) {
    return 'Not supplied'
  }
  if (!currency) {
    return text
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

export function tenorText(lineCount: number | null, frequency: string | null | undefined): string {
  if (lineCount == null) {
    return 'Not supplied'
  }
  const instalments = lineCount === 1 ? '1 instalment' : `${lineCount} instalments`
  return frequency ? `${instalments}, ${labelOf(frequency)}` : instalments
}

export function nextRepaymentText(line: ScheduleLine | null, state: ScheduleState): string {
  if (state === 'loading') {
    return 'Loading the schedule'
  }
  if (state === 'error') {
    return 'The schedule could not be loaded'
  }
  if (!line) {
    return 'No unpaid instalment on the current schedule'
  }
  return formatDate(line.dueDate)
}

export function accountFigures(account: LoanAccount, schedule: Schedule | null, scheduleState: ScheduleState): Figure[] {
  const currency = account.currencyCode
  const next = scheduleState === 'ready' ? nextUnpaidInstalment(schedule?.lines ?? []) : null
  const tenor =
    scheduleState === 'loading'
      ? 'Loading the schedule'
      : scheduleState === 'ready'
        ? tenorText(schedule?.lines.length ?? 0, account.repaymentFrequency)
        : 'Not supplied'
  return [
    { label: 'Loan account number', value: textOr(account.reference) },
    { label: 'Loan status', value: labelOf(account.status) },
    { label: 'Currency', value: textOr(currency) },
    { label: 'Original principal', value: moneyText(account.originalPrincipal, currency) },
    { label: 'Disbursed amount', value: 'Not supplied' },
    { label: 'Core disbursement reference', value: textOr(account.coreDisbursementReference) },
    { label: 'Outstanding principal', value: moneyText(account.outstandingPrincipal, currency) },
    { label: 'Outstanding interest', value: moneyText(account.outstandingInterest, currency) },
    { label: 'Accrued interest', value: moneyText(account.accruedInterest, currency) },
    { label: 'Outstanding fees', value: moneyText(account.outstandingFees, currency) },
    { label: 'Outstanding penalties', value: moneyText(account.outstandingPenalties, currency) },
    { label: 'Overpayment', value: moneyText(account.overpayment, currency) },
    { label: 'Total outstanding', value: moneyText(account.totalOutstanding, currency) },
    { label: 'Interest rate', value: rateText(account.interestRate) },
    { label: 'Interest method', value: labelOf(account.interestMethod) },
    { label: 'Repayment frequency', value: labelOf(account.repaymentFrequency) },
    { label: 'Day count', value: labelOf(account.dayCountConvention) },
    { label: 'Loan tenor', value: tenor },
    { label: 'Disbursement date', value: formatDate(account.disbursementDate) },
    { label: 'Maturity date', value: formatDate(account.maturityDate) },
    { label: 'Next repayment date', value: nextRepaymentText(next, scheduleState) },
    { label: 'Next instalment', value: next ? moneyText(next.instalmentAmount, currency) : nextRepaymentText(next, scheduleState) },
    { label: 'Schedule version', value: textOr(account.scheduleVersion) },
    { label: 'Activated', value: formatWhen(account.activatedAt) },
    { label: 'Closed', value: formatWhen(account.closedAt) },
  ]
}

export function customerFigures(
  account: LoanAccount,
  customer: ServicingCustomer | null,
  state: ScheduleState,
): Figure[] {
  if (state === 'loading') {
    return [
      { label: 'Customer', value: 'Loading the customer' },
      { label: 'Customer id', value: textOr(account.customerId) },
    ]
  }
  return [
    { label: 'Customer', value: state === 'error' ? 'The customer record could not be loaded' : textOr(customer?.displayName) },
    { label: 'Customer reference', value: textOr(customer?.customerReference) },
    { label: 'Customer id', value: textOr(customer?.id ?? account.customerId) },
    { label: 'Email', value: textOr(customer?.email) },
    { label: 'Phone', value: textOr(customer?.phoneNumber) },
    { label: 'Customer status', value: customer?.status ? labelOf(customer.status) : 'Not supplied' },
  ]
}

export function balanceFigures(balance: Balance): Figure[] {
  const currency = balance.currencyCode
  return [
    { label: 'As of', value: formatDate(balance.asOf) },
    { label: 'Loan status', value: labelOf(balance.status) },
    { label: 'Currency', value: textOr(currency) },
    { label: 'Outstanding principal', value: moneyText(balance.outstandingPrincipal, currency) },
    { label: 'Accrued interest', value: moneyText(balance.accruedInterest, currency) },
    { label: 'Outstanding interest', value: moneyText(balance.outstandingInterest, currency) },
    { label: 'Outstanding fees', value: moneyText(balance.outstandingFees, currency) },
    { label: 'Outstanding penalties', value: moneyText(balance.outstandingPenalties, currency) },
    { label: 'Overpayment', value: moneyText(balance.overpayment, currency) },
    { label: 'Total outstanding', value: moneyText(balance.totalOutstanding, currency) },
  ]
}

export function quoteFigures(quote: SettlementQuote): Figure[] {
  const currency = quote.currencyCode
  return [
    { label: 'Value date', value: formatDate(quote.valueDate) },
    { label: 'Principal', value: moneyText(quote.principal, currency) },
    { label: 'Accrued interest', value: moneyText(quote.accruedInterest, currency) },
    { label: 'Unearned interest', value: moneyText(quote.unearnedInterest, currency) },
    { label: 'Fees', value: moneyText(quote.fees, currency) },
    { label: 'Penalties', value: moneyText(quote.penalties, currency) },
    { label: 'Early settlement fee', value: moneyText(quote.earlyFee, currency) },
    { label: 'Interest credit', value: moneyText(quote.interestCredit, currency) },
    { label: 'Total due', value: moneyText(quote.totalDue, currency) },
  ]
}
