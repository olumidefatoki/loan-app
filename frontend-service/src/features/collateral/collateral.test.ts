import { describe, expect, it } from 'vitest'
import { toAllocate, toCreateCollateral, toCreateGuarantor } from './payload'
import { registerCollateralSchema, registerGuarantorSchema } from './schemas'

const CUSTOMER_ID = '33333333-3333-4333-8333-333333333333'
const APPLICATION_ID = '22222222-2222-4222-8222-222222222222'
const COLLATERAL_ID = '11111111-1111-4111-8111-111111111111'

function registration(overrides: Record<string, unknown> = {}) {
  return {
    customerId: CUSTOMER_ID,
    collateralType: 'LAND',
    description: 'Plot at Ikeja',
    ownerName: 'Chioma Adeyemi',
    ownerIdentifier: '',
    identificationNumber: 'LP-19',
    location: 'Ikeja',
    marketValue: '10000000.00',
    forcedSaleValue: '7000000.00',
    eligibleLendingValue: '',
    valuationDate: '2026-12-01',
    expiryDate: '2027-12-01',
    valuerName: 'Ada Okonkwo',
    valuerReference: '',
    lendingRatio: '',
    insurerName: '',
    policyNumber: '',
    coverAmount: '',
    insuranceStartDate: '',
    insuranceExpiryDate: '',
    ...overrides,
  }
}

describe('collateral registration', () => {
  it('accepts land without insurance and leaves eligible value for the service', () => {
    const parsed = registerCollateralSchema.parse(registration())
    const body = toCreateCollateral(parsed)
    expect(body.insurance).toBeNull()
    expect(body.eligibleLendingValue).toBeNull()
    expect(body.lendingRatio).toBeNull()
    expect(body.marketValue).toBe('10000000.00')
  })

  it('requires insurance for a vehicle and rejects a ratio above the policy', () => {
    const missingInsurance = registerCollateralSchema.safeParse(registration({ collateralType: 'VEHICLE' }))
    expect(missingInsurance.success).toBe(false)
    const highRatio = registerCollateralSchema.safeParse(
      registration({
        collateralType: 'VEHICLE',
        lendingRatio: '0.80',
        insurerName: 'Leadway',
        policyNumber: 'POL-1',
        coverAmount: '8000000.00',
        insuranceStartDate: '2026-12-01',
        insuranceExpiryDate: '2027-12-01',
      }),
    )
    expect(highRatio.success).toBe(false)
  })

  it('sends the allocation amount without a client-side coverage figure', () => {
    const body = toAllocate(COLLATERAL_ID, {
      applicationId: APPLICATION_ID,
      allocatedAmount: '2500000.00',
      sharedSecurity: true,
    })
    expect(body).toEqual({
      collateralId: COLLATERAL_ID,
      allocatedAmount: '2500000.00',
      sharedSecurity: true,
    })
    expect(body).not.toHaveProperty('coverageRatio')
  })
})

describe('guarantor registration', () => {
  it('requires recorded consent and an employer for employed guarantors', () => {
    const parsed = registerGuarantorSchema.safeParse({
      fullName: 'Tunde Bakare',
      phoneNumber: '+2348011112222',
      email: '',
      addressLine: '12 Broad Street',
      bvn: '12345678901',
      nin: '10987654321',
      bvnVerificationReference: 'BVN-1',
      ninVerificationReference: 'NIN-1',
      employmentStatus: 'EMPLOYED',
      employerName: '',
      jobTitle: '',
      monthlyIncome: '400000.00',
      monthlyObligations: '50000.00',
      consentGiven: false,
      consentStatement: 'I agree to guarantee this facility.',
    })
    expect(parsed.success).toBe(false)
  })

  it('sends consent as recorded and omits a blank email', () => {
    const parsed = registerGuarantorSchema.parse({
      fullName: 'Tunde Bakare',
      phoneNumber: '+2348011112222',
      email: '',
      addressLine: '12 Broad Street',
      bvn: '12345678901',
      nin: '10987654321',
      bvnVerificationReference: 'BVN-1',
      ninVerificationReference: 'NIN-1',
      employmentStatus: 'RETIRED',
      employerName: '',
      jobTitle: '',
      monthlyIncome: '0.00',
      monthlyObligations: '0.00',
      consentGiven: true,
      consentStatement: 'I agree to guarantee this facility.',
    })
    expect(toCreateGuarantor(parsed)).toMatchObject({
      consentGiven: true,
      email: null,
      employerName: null,
      bvn: '12345678901',
    })
  })
})
