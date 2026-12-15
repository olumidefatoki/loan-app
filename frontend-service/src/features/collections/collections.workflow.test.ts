import { describe, expect, it } from 'vitest'
import { promisePayload, restructuringPayload, type RestructuringDraft } from './payload'
import { rateFigure, scheduleVersions } from './workflow'
import type { Restructuring } from './types'

const draft = (overrides: Partial<RestructuringDraft> = {}): RestructuringDraft => ({
  type: 'TENOR_EXTENSION',
  justification: 'Customer income fell after the last instalment.',
  tenure: '12',
  interestRate: '9',
  repaymentFrequency: 'WEEKLY',
  repaymentDayOfMonth: '',
  holidayRule: '',
  revisedInstalment: '4000',
  moratoriumDays: '30',
  partialSettlementAmount: '1000',
  revisedMaturity: '2027-01-01',
  valueDate: '',
  ...overrides,
})

function link(previousVersion: number, newVersion: number): Restructuring {
  return {
    id: 'id',
    loanAccountId: 'loan',
    type: 'TENOR_EXTENSION',
    status: 'APPROVED',
    justification: null,
    tenure: null,
    interestRate: null,
    repaymentFrequency: null,
    moratoriumDays: null,
    partialSettlementAmount: null,
    revisedInstalment: null,
    revisedMaturity: null,
    daysPastDueAtRequest: null,
    bucketAtRequest: null,
    overdueAtRequest: null,
    daysPastDueAtDecision: null,
    bucketAtDecision: null,
    overdueAtDecision: null,
    outstandingPrincipalBefore: null,
    outstandingInterestBefore: null,
    outstandingPrincipalAfter: null,
    outstandingInterestAfter: null,
    reconciliationMatched: null,
    reconciliationDifference: null,
    approval: null,
    schedule: {
      previousScheduleId: null,
      newScheduleId: null,
      previousVersion,
      newVersion,
      preserved: true,
    },
  }
}

describe('collections workflow', () => {
  it('keeps a promise payload free of an existing record id', () => {
    const body = promisePayload({ amount: '1500.50', promiseDate: '2026-12-20', note: '' })
    expect(body).toEqual({ amount: '1500.50', promiseDate: '2026-12-20', note: undefined })
    expect(body).not.toHaveProperty('id')
    expect(body).not.toHaveProperty('status')
  })

  it('sends only the terms the restructuring type uses', () => {
    const extension = restructuringPayload(draft())
    expect(extension.tenure).toBe(12)
    expect(extension).not.toHaveProperty('revisedInstalment')
    expect(extension).not.toHaveProperty('partialSettlementAmount')
    expect(extension).not.toHaveProperty('interestRate')

    const revised = restructuringPayload(draft({ type: 'REVISED_AMOUNT' }))
    expect(revised.revisedInstalment).toBe('4000')
    expect(revised).not.toHaveProperty('partialSettlementAmount')
  })

  it('keeps both the previous and revised schedule versions', () => {
    expect(scheduleVersions([link(1, 2), link(2, 3)])).toEqual([1, 2, 3])
  })

  it('shows a collection rate only when reporting defined it', () => {
    expect(rateFigure('0.000000', false)).toBe('Not defined')
    expect(rateFigure('0.250000', true)).toBe('0.250000')
  })
})
