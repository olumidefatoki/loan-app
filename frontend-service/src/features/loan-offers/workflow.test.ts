import { describe, expect, it } from 'vitest'
import { formatDate, moneyText, termFigures } from './display'
import { acceptanceBody } from './payload'
import type { LoanOffer, ScheduleItem } from './types'
import {
  acceptanceRecorded,
  canAccept,
  canDecline,
  checksumsMatch,
  countByStatus,
  customerAcceptBlock,
  downloadIsAuthentic,
  identityReference,
  isExpired,
  scheduleBounds,
  signatureProgress,
  signatureRecorded,
} from './workflow'

const NOW = new Date('2026-12-14T12:00:00Z')

function offer(overrides: Partial<LoanOffer> = {}): LoanOffer {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    reference: 'OFF-1',
    applicationId: null,
    applicationReference: 'APP-1',
    customerId: null,
    customerName: 'Chioma Adeyemi',
    customerReference: 'CUS-1',
    status: 'ISSUED',
    expiresAt: '2026-12-20T00:00:00Z',
    acceptedAt: null,
    version: 4,
    offerVersion: 1,
    engineVersion: 'calc-1',
    calculationFingerprint: 'finger',
    terms: {
      productId: null,
      productCode: 'WC',
      productName: 'Working capital',
      productVersionId: null,
      principal: '250000.00',
      currencyCode: 'NGN',
      interestRate: '18.5',
      interestMethod: 'REDUCING_BALANCE',
      interestPeriod: 'ANNUAL',
      tenure: 12,
      tenureUnit: 'MONTHS',
      repaymentFrequency: 'MONTHLY',
      dayCountConvention: null,
      roundingPrecision: null,
      roundingMethod: null,
      gracePeriodDays: null,
      instalmentAmount: '23000.00',
      processingFees: '2500.00',
      otherFees: '0.00',
      taxes: '187.50',
      taxRate: '7.5',
      totalInterest: '1500.50',
      totalRepayment: '251500.50',
      netDisbursement: '247312.50',
      disbursementDate: '2026-12-14',
      fees: [{ type: 'PROCESSING', name: 'Processing', calculation: 'FLAT', amount: '2500.00', rate: null, charged: '2500.00' }],
      disbursementConditions: null,
      collateralDetails: null,
      guarantorDetails: null,
      defaultProvisions: null,
    },
    agreementId: null,
    agreementChecksum: 'abc123',
    signatureDisclaimer: 'Recorded acceptance',
    ...overrides,
  }
}

describe('loan offer rules', () => {
  it('refuses an expired offer and an offer at the exact expiry instant', () => {
    expect(canAccept(offer({ status: 'EXPIRED', expiresAt: '2026-12-20T00:00:00Z' }), NOW).allowed).toBe(false)
    expect(canAccept(offer({ expiresAt: '2026-12-14T12:00:00Z' }), NOW).reason).toMatch(/expired/i)
    expect(isExpired(offer({ expiresAt: '2026-12-14T12:00:00Z' }), NOW)).toBe(true)
  })

  it('allows an issued offer that has not reached its stored expiry', () => {
    expect(canAccept(offer(), NOW)).toEqual({ allowed: true, reason: null })
  })

  it('does not treat a closed or draft offer as acceptable', () => {
    expect(canAccept(offer({ status: 'ACCEPTED', acceptedAt: '2026-12-14T00:00:00Z' }), NOW).allowed).toBe(false)
    expect(canAccept(offer({ status: 'DRAFT' }), NOW).allowed).toBe(false)
    expect(canDecline(offer({ status: 'EXPIRED' }), NOW).allowed).toBe(false)
  })

  it('blocks acceptance when identity, blacklist, or a compliance hold is not clear', () => {
    expect(customerAcceptBlock({ id: '1', displayName: 'A', kycStatus: 'REVIEW', blacklisted: false, complianceHold: false })).toMatch(/not verified/i)
    expect(customerAcceptBlock({ id: '1', displayName: 'A', kycStatus: 'VERIFIED', blacklisted: true, complianceHold: false })).toMatch(/blacklist/i)
    expect(customerAcceptBlock({ id: '1', displayName: 'A', kycStatus: 'VERIFIED', blacklisted: false, complianceHold: true })).toMatch(/compliance hold/i)
    expect(customerAcceptBlock({ id: '1', displayName: 'A', kycStatus: 'VERIFIED', blacklisted: false, complianceHold: false })).toBeNull()
  })

  it('uses the latest successful identity check reference', () => {
    expect(
      identityReference([
        { outcome: 'FAILED', reference: 'OLD', completedAt: '2026-12-02T00:00:00Z' },
        { outcome: 'CLEAR', reference: 'KYC-1', completedAt: '2026-12-01T00:00:00Z' },
        { outcome: 'VERIFIED', reference: 'KYC-2', completedAt: '2026-12-03T00:00:00Z' },
      ]),
    ).toBe('KYC-2')
    expect(identityReference([{ outcome: 'FAILED', reference: 'KYC-9', completedAt: null }])).toBeNull()
  })

  it('sends the checkbox value and the agreement checksum without marking the offer accepted locally', () => {
    expect(
      acceptanceBody({
        version: 4,
        identityVerificationReference: ' KYC-2 ',
        agreementRead: false,
        checksum: ' AbC ',
      }),
    ).toEqual({
      version: 4,
      identityVerificationReference: 'KYC-2',
      agreementRead: false,
      expectedChecksum: 'AbC',
    })
    expect(acceptanceRecorded(offer())).toBe(false)
    expect(acceptanceRecorded(offer({ status: 'ACCEPTED', acceptedAt: null }))).toBe(false)
    expect(acceptanceRecorded(offer({ status: 'ACCEPTED', acceptedAt: '2026-12-14T00:00:00Z' }))).toBe(true)
    expect(signatureRecorded({ id: null, acceptedAt: null, identityVerificationReference: null, kycStatus: null, signatureProvider: 'PLATFORM_RECORD', signatureAssurance: null, signatureReference: 'ref', disclaimer: null })).toBe(false)
    expect(
      signatureRecorded({
        id: null,
        acceptedAt: '2026-12-14T00:00:00Z',
        identityVerificationReference: 'KYC-2',
        kycStatus: 'VERIFIED',
        signatureProvider: 'PLATFORM_RECORD',
        signatureAssurance: 'RECORDED_ACCEPTANCE',
        signatureReference: 'sig-1',
        disclaimer: null,
      }),
    ).toBe(true)
  })

  it('matches checksums without treating a missing digest as authentic', () => {
    expect(checksumsMatch('AbC', 'abc')).toBe(true)
    expect(downloadIsAuthentic('abc', 'ABC', 'abc')).toBe(true)
    expect(downloadIsAuthentic('abc', 'nope', 'abc')).toBe(false)
    expect(downloadIsAuthentic('abc', null, null)).toBe(false)
  })

  it('reads repayment dates from the schedule and interest from the offer', () => {
    const schedule: ScheduleItem[] = [
      {
        instalmentNumber: 2,
        dueDate: '2026-01-01',
        openingBalance: '1',
        principalDue: '1',
        interestDue: '9999.00',
        instalmentAmount: '1',
        closingBalance: '0',
      },
      {
        instalmentNumber: 1,
        dueDate: '2026-03-01',
        openingBalance: '2',
        principalDue: '1',
        interestDue: '1',
        instalmentAmount: '1',
        closingBalance: '1',
      },
    ]
    expect(scheduleBounds(schedule)).toEqual({ first: '2026-03-01', last: '2026-01-01' })
    const figures = termFigures(offer(), schedule)
    expect(figures.find((figure) => figure.label === 'Total interest')?.value).toBe(moneyText('1500.50', 'NGN'))
    expect(figures.find((figure) => figure.label === 'First repayment date')?.value).toBe(formatDate('2026-03-01'))
    expect(figures.find((figure) => figure.label === 'Applicable fees')?.value).toContain('Processing')
    expect(figures.find((figure) => figure.label === 'Customer name')?.value).toBe('Chioma Adeyemi')
  })

  it('keeps signature evidence incomplete until the agreement returns it', () => {
    const steps = signatureProgress(offer(), null, NOW)
    expect(steps.find((step) => step.id === 'evidence')?.state).toBe('waiting')
    expect(steps.find((step) => step.id === 'acceptance')?.state).not.toBe('complete')
  })

  it('counts only the statuses returned for the customer', () => {
    expect(countByStatus([
      { id: '1', reference: null, applicationId: null, applicationReference: null, productName: null, status: 'ISSUED', principal: null, currencyCode: null, instalmentAmount: null, expiresAt: null, version: 1 },
      { id: '2', reference: null, applicationId: null, applicationReference: null, productName: null, status: 'EXPIRED', principal: null, currencyCode: null, instalmentAmount: null, expiresAt: null, version: 1 },
    ])).toMatchObject({ ISSUED: 1, EXPIRED: 1, ACCEPTED: 0 })
  })
})
