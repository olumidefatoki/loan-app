import { describe, expect, it } from 'vitest'
import { individualPayload, smePayload } from './payload'
import { individualProfileSchema, updateCustomerSchema } from './schemas'
import type { Customer, CustomerDocument, KycDetail } from './types'
import { kycGaps, onboardingStage } from './workflow'

const customer = {
  id: '11111111-1111-4111-8111-111111111111',
  customerReference: 'CUS1',
  customerType: 'INDIVIDUAL',
  status: 'PENDING',
  category: 'RETAIL',
  displayName: 'Ada Okonkwo',
  email: 'ada@example.com',
  phoneNumber: '+2348012345678',
  userId: null,
  branchId: null,
  kycStatus: 'NOT_STARTED',
  riskClassification: null,
  blacklisted: false,
  blacklistReason: null,
  complianceHold: false,
  complianceHoldReason: null,
  disbursementAllowed: false,
  disbursementBlockedReasons: [],
  individual: null,
  sme: null,
  addresses: [],
  directors: [],
  beneficialOwners: [],
  authorisedRepresentatives: [],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
} satisfies Customer

const kyc = {
  customerId: customer.id,
  kycStatus: 'NOT_STARTED',
  complianceHold: false,
  complianceHoldReason: null,
  disbursementAllowed: false,
  disbursementBlockedReasons: [],
  checks: [],
  reviewCases: [],
} satisfies KycDetail

describe('customer onboarding rules', () => {
  it('treats a customer without a profile as a draft', () => {
    expect(onboardingStage(customer, kyc)).toBe('DRAFT')
  })

  it('treats a saved profile that has not been verified as submitted', () => {
    const saved = {
      ...customer,
      individual: {
        fullName: 'Ada Okonkwo',
        dateOfBirth: '1990-01-01',
        phoneNumber: '+2348012345678',
        email: 'ada@example.com',
        bvnMasked: '•••••••5678',
        ninMasked: '•••••••4321',
        employmentStatus: 'EMPLOYED',
        employerName: 'Bank',
        occupation: 'Analyst',
        monthlyIncome: '100000.00',
        monthlyExpenses: '20000.00',
        nextOfKinName: 'Tunde',
        nextOfKinRelationship: 'Brother',
        nextOfKinPhone: '+2348011111111',
        nextOfKinAddress: 'Lagos',
      },
    } satisfies Customer
    expect(onboardingStage(saved, kyc)).toBe('SUBMITTED')
  })

  it('maps backend KYC outcomes onto the onboarding stages', () => {
    expect(onboardingStage(customer, { ...kyc, kycStatus: 'VERIFIED' })).toBe('APPROVED')
    expect(onboardingStage(customer, { ...kyc, kycStatus: 'FAILED' })).toBe('REJECTED')
    expect(onboardingStage(customer, {
      ...kyc,
      kycStatus: 'REVIEW',
      checks: [{ id: '1', checkType: 'BVN', outcome: 'TIMED_OUT', provider: null, reference: null, detail: null, completedAt: null }],
    })).toBe('VERIFICATION_PENDING')
    expect(onboardingStage(customer, {
      ...kyc,
      kycStatus: 'REVIEW',
      checks: [{ id: '1', checkType: 'BVN', outcome: 'FAILED', provider: null, reference: null, detail: null, completedAt: null }],
      reviewCases: [{ id: '2', caseType: 'KYC_FAILURE', status: 'OPEN', mandatoryHold: true, summary: 'Failed', openedAt: null }],
    })).toBe('INFORMATION_REQUESTED')
  })

  it('requires the documents the bank checks before KYC', () => {
    const ready = {
      ...customer,
      individual: {
        fullName: 'Ada Okonkwo',
        dateOfBirth: '1990-01-01',
        phoneNumber: '+2348012345678',
        email: 'ada@example.com',
        bvnMasked: 'masked',
        ninMasked: 'masked',
        employmentStatus: 'EMPLOYED',
        employerName: null,
        occupation: null,
        monthlyIncome: '1.00',
        monthlyExpenses: '1.00',
        nextOfKinName: 'Tunde',
        nextOfKinRelationship: 'Brother',
        nextOfKinPhone: '+2348011111111',
        nextOfKinAddress: 'Lagos',
      },
      addresses: [{
        id: 'a',
        addressType: 'RESIDENTIAL',
        line1: '14 Marina',
        line2: null,
        city: 'Lagos Island',
        state: 'Lagos',
        countryCode: 'NG',
        postalCode: null,
      }],
    } satisfies Customer
    const documents = [
      document('IDENTITY'),
    ] satisfies CustomerDocument[]
    expect(kycGaps(ready, documents)).toContain('Proof of address is required')
    expect(kycGaps(ready, [...documents, document('PROOF_OF_ADDRESS')])).toEqual([])
  })

  it('composes the legal name and keeps identity numbers on the profile request only', () => {
    const parsed = individualProfileSchema.parse({
      firstName: 'Ada',
      middleName: 'Chioma',
      lastName: 'Okonkwo',
      dateOfBirth: '1990-04-04',
      phoneNumber: '08012345678',
      email: 'ada@example.com',
      bvn: '12345678901',
      nin: '10987654321',
      line1: '14 Marina Road',
      line2: '',
      lga: 'Lagos Island',
      state: 'Lagos',
      postalCode: '',
      employmentStatus: 'EMPLOYED',
      employerName: 'Northwind',
      occupation: 'Analyst',
      monthlyIncome: '250000.50',
      monthlyExpenses: '80000',
      kinName: 'Tunde Okonkwo',
      kinRelationship: 'Brother',
      kinPhone: '+2348098765432',
      kinAddress: 'Ikeja',
      dataProcessing: true,
      identityVerification: true,
    })
    const body = individualPayload(parsed)
    expect(body.fullName).toBe('Ada Chioma Okonkwo')
    expect(body.phoneNumber).toBe('+2348012345678')
    expect(body.residentialAddress.city).toBe('Lagos Island')
    expect(body.residentialAddress.state).toBe('Lagos')
    expect(body).not.toHaveProperty('gender')
    expect(body.bvn).toBe('12345678901')
  })

  it('records years in operation as an incorporation date', () => {
    const body = smePayload({
      registeredBusinessName: 'Okeke Stores Limited',
      tradingName: 'Okeke Stores',
      cacRegistrationNumber: 'RC123456',
      businessType: 'LIMITED_LIABILITY',
      businessSector: 'Retail trade',
      yearsInOperation: '8',
      line1: '14 Marina Road',
      line2: '',
      lga: 'Lagos Island',
      state: 'Lagos',
      postalCode: '',
      annualTurnover: '12000000',
      monthlyRevenue: '1000000',
      operatingExpenses: '400000',
      taxIdentificationNumber: '12345678',
      representatives: [{ fullName: 'Ngozi Okeke', phoneNumber: '+2348011111111', email: '', position: 'Director' }],
      dataProcessing: true,
      identityVerification: true,
    }, new Date('2026-06-01T00:00:00Z'))
    expect(body.incorporationDate).toBe('2018-01-01')
    expect(body.authorisedRepresentatives[0]?.email).toBeUndefined()
  })

  it('refuses activation until KYC is verified', () => {
    const result = updateCustomerSchema.safeParse({
      displayName: 'Ada Okonkwo',
      email: 'ada@example.com',
      phoneNumber: '+2348012345678',
      category: 'RETAIL',
      branchId: '11111111-1111-4111-8111-111111111111',
      status: 'ACTIVE',
      blacklistReason: '',
      riskClassification: '',
      kycVerified: false,
    })
    expect(result.success).toBe(false)
  })
})

function document(documentType: CustomerDocument['documentType']): CustomerDocument {
  return {
    id: documentType,
    documentType,
    fileName: `${documentType}.pdf`,
    contentType: 'application/pdf',
    sizeBytes: 10,
    checksumSha256: 'abc',
    malwareScanStatus: 'CLEAN',
    createdAt: '2026-01-01T00:00:00Z',
  }
}
