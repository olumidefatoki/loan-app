import { describe, expect, it } from 'vitest'
import { formatMoney } from '../../utils/money'
import { preserveDecimalJson } from './decimals'
import { accountFigures } from './display'
import { settlementPayload } from './payload'
import type { LoanAccount, ScheduleLine, SettlementQuote } from './types'
import {
  attemptFor,
  classifyPayment,
  isClosedAccount,
  isPositiveMoney,
  isRepaymentException,
  nextUnpaidInstalment,
  paymentFingerprint,
} from './workflow'

const account: LoanAccount = {
  id: '11111111-1111-4111-8111-111111111111',
  reference: 'LN-100',
  applicationId: null,
  customerId: '33333333-3333-4333-8333-333333333333',
  branchId: null,
  currencyCode: 'NGN',
  status: 'ACTIVE',
  originalPrincipal: '100.00',
  outstandingPrincipal: '100.00',
  accruedInterest: '20.00',
  outstandingInterest: '20.00',
  outstandingFees: '5.00',
  outstandingPenalties: '1.00',
  overpayment: '0.00',
  totalOutstanding: '999.99',
  disbursementDate: '2026-01-15',
  maturityDate: '2027-01-15',
  accrualStart: null,
  lastAccruedThrough: null,
  interestMethod: 'REDUCING_BALANCE',
  interestRate: '18.5',
  repaymentFrequency: 'MONTHLY',
  dayCountConvention: null,
  scheduleVersion: 1,
  coreDisbursementReference: 'CORE-1',
  activatedAt: null,
  closedAt: null,
}

function line(number: number, status: string): ScheduleLine {
  return {
    number,
    contractualDueDate: '2026-02-15',
    dueDate: '2026-02-15',
    openingBalance: '100.00',
    principalDue: '40.00',
    interestDue: '10.00',
    instalmentAmount: '50.00',
    closingBalance: '70.00',
    principalPaid: '0.00',
    interestPaid: '0.00',
    penaltyAccrued: '0.00',
    status,
  }
}

describe('loan servicing financial safety', () => {
  it('keeps money from the response as a decimal string', () => {
    const parsed = preserveDecimalJson(
      '{"success":true,"data":{"totalOutstanding":9007199254740993.25,"interestRate":18.50,"scheduleVersion":2}}',
    ) as { data: { totalOutstanding: string; interestRate: string; scheduleVersion: number } }
    expect(parsed.data.totalOutstanding).toBe('9007199254740993.25')
    expect(parsed.data.interestRate).toBe('18.50')
    expect(parsed.data.scheduleVersion).toBe(2)
    expect(formatMoney(parsed.data.totalOutstanding, 'NGN')).toContain('9,007,199,254,740,993.25')
  })

  it('shows the total outstanding returned for the account', () => {
    const figures = accountFigures(account, null, 'error')
    expect(figures.find((figure) => figure.label === 'Total outstanding')?.value).toBe(formatMoney('999.99', 'NGN'))
    expect(figures.find((figure) => figure.label === 'Disbursed amount')?.value).toBe('Not supplied')
    expect(figures.find((figure) => figure.label === 'Total outstanding')?.value).not.toContain('126')
  })

  it('selects the earliest unpaid instalment without combining amounts', () => {
    const next = nextUnpaidInstalment([line(1, 'PAID'), line(3, 'SCHEDULED'), line(2, 'PARTIAL')])
    expect(next?.number).toBe(2)
    expect(next?.closingBalance).toBe('70.00')
  })

  it('classifies pending, failed, reversed, and unknown payment statuses', () => {
    expect(classifyPayment('AWAITING_CONFIRMATION')).toBe('pending')
    expect(classifyPayment('REVERSAL_PENDING')).toBe('pending')
    expect(classifyPayment('POSTED')).toBe('posted')
    expect(classifyPayment('FAILED')).toBe('failed')
    expect(classifyPayment('REVERSED')).toBe('reversed')
    expect(classifyPayment('SETTLED_MAYBE')).toBe('unknown')
    expect(classifyPayment(null)).toBe('unknown')
    expect(isRepaymentException({ status: 'POSTED', failureReason: null })).toBe(false)
    expect(isRepaymentException({ status: 'REVERSED', failureReason: null })).toBe(false)
    expect(isRepaymentException({ status: 'AWAITING_CONFIRMATION', failureReason: null })).toBe(true)
    expect(isRepaymentException({ status: 'SOMETHING_ELSE', failureReason: null })).toBe(true)
  })

  it('reuses one request key until the repayment changes', () => {
    const fingerprint = paymentFingerprint(['loan', '250.00', 'BANK_TRANSFER', '', ''])
    const first = attemptFor(null, fingerprint, () => 'key-1')
    const retry = attemptFor(first, fingerprint, () => 'key-2')
    const changed = attemptFor(first, paymentFingerprint(['loan', '300.00', 'BANK_TRANSFER', '', '']), () => 'key-2')
    expect(retry.key).toBe('key-1')
    expect(changed.key).toBe('key-2')
  })

  it('sends the quoted settlement total unchanged', () => {
    const quote: SettlementQuote = {
      loanAccountId: account.id,
      valueDate: '2026-06-01',
      currencyCode: 'NGN',
      principal: '800.00',
      accruedInterest: '20.00',
      unearnedInterest: '0.00',
      fees: '5.00',
      penalties: '1.00',
      earlyFee: '10.00',
      interestCredit: '0.00',
      totalDue: '1000.15',
    }
    const body = settlementPayload(quote, { channel: 'BRANCH', valueDate: '2026-01-01', externalReference: 'ext' }, 'key-9')
    expect(body).toEqual({
      amount: '1000.15',
      channel: 'BRANCH',
      idempotencyKey: 'key-9',
      valueDate: '2026-06-01',
      externalReference: 'ext',
    })
  })

  it('reads closure only from the account status', () => {
    expect(isClosedAccount({ status: 'CLOSED' })).toBe(true)
    expect(isClosedAccount({ status: 'ACTIVE' })).toBe(false)
    expect(isClosedAccount(account)).toBe(false)
  })

  it('rejects amounts that are not a positive decimal', () => {
    expect(isPositiveMoney('250.50')).toBe(true)
    expect(isPositiveMoney('0')).toBe(false)
    expect(isPositiveMoney('0.00')).toBe(false)
    expect(isPositiveMoney('-1.00')).toBe(false)
    expect(isPositiveMoney('10.55555')).toBe(false)
  })
})
