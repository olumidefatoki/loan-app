import { z } from 'zod'
import { isUuid } from '../../../utils/ids'
import { BANKS, NIGERIAN_STATES, toInternationalPhone } from '../labels'

const states = NIGERIAN_STATES
const money = z.string().trim().regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount with up to two decimal places')
const identityNumber = z.string().trim().regex(/^\d{11}$/, 'Enter the 11-digit number')
const dateValue = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a date')

function phoneField() {
  return z.string().trim().superRefine((value, ctx) => {
    if (!/^\+[1-9]\d{7,14}$/.test(toInternationalPhone(value))) {
      ctx.addIssue({ code: 'custom', message: 'Use the international format, for example +2348012345678' })
    }
  })
}

function emailField() {
  return z
    .string()
    .trim()
    .min(1, 'Enter an email address')
    .max(255, 'Enter a shorter email address')
    .refine((value) => z.email().safeParse(value).success, 'Enter a valid email address')
}

function optionalEmail() {
  return z
    .string()
    .trim()
    .max(255, 'Enter a shorter email address')
    .refine((value) => value.length === 0 || z.email().safeParse(value).success, 'Enter a valid email address')
}

function optionalIdentity() {
  return z.string().trim().refine((value) => value.length === 0 || /^\d{11}$/.test(value), 'Enter the 11-digit number')
}

const addressFields = {
  line1: z.string().trim().min(1, 'Enter the address').max(255, 'Enter a shorter address'),
  line2: z.string().trim().max(255, 'Enter a shorter address'),
  lga: z.string().trim().min(1, 'Enter the LGA').max(120, 'Enter a shorter LGA'),
  state: z.enum(states, { error: 'Select a state' }),
  postalCode: z.string().trim().max(16, 'Enter a shorter postal code'),
}

export const registrationSchema = z
  .object({
    customerType: z.enum(['INDIVIDUAL', 'SME']),
    category: z.enum(['', 'RETAIL', 'MICRO', 'SMALL', 'MEDIUM', 'CORPORATE']),
    branchId: z.string().trim().refine((value) => isUuid(value), 'Select a branch'),
    firstName: z.string().trim().max(255),
    middleName: z.string().trim().max(255),
    lastName: z.string().trim().max(255),
    businessName: z.string().trim().max(255),
    email: emailField(),
    phoneNumber: phoneField(),
    dataProcessing: z.boolean(),
    identityVerification: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.customerType === 'INDIVIDUAL') {
      if (value.firstName.length === 0) {
        ctx.addIssue({ code: 'custom', path: ['firstName'], message: 'Enter the first name' })
      }
      if (value.lastName.length === 0) {
        ctx.addIssue({ code: 'custom', path: ['lastName'], message: 'Enter the last name' })
      }
    } else if (value.businessName.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['businessName'], message: 'Enter the registered business name' })
    }
    if (!value.dataProcessing) {
      ctx.addIssue({ code: 'custom', path: ['dataProcessing'], message: 'Data processing consent is required' })
    }
    if (!value.identityVerification) {
      ctx.addIssue({ code: 'custom', path: ['identityVerification'], message: 'Identity verification consent is required' })
    }
  })

export const individualProfileSchema = z
  .object({
    firstName: z.string().trim().min(1, 'Enter the first name').max(255, 'Enter a shorter name'),
    middleName: z.string().trim().max(255, 'Enter a shorter name'),
    lastName: z.string().trim().min(1, 'Enter the last name').max(255, 'Enter a shorter name'),
    dateOfBirth: dateValue,
    phoneNumber: phoneField(),
    email: emailField(),
    bvn: identityNumber,
    nin: identityNumber,
    ...addressFields,
    employmentStatus: z.enum(['EMPLOYED', 'SELF_EMPLOYED', 'UNEMPLOYED', 'STUDENT', 'RETIRED']),
    employerName: z.string().trim().max(255, 'Enter a shorter employer name'),
    occupation: z.string().trim().max(255, 'Enter a shorter occupation'),
    monthlyIncome: money,
    monthlyExpenses: money,
    kinName: z.string().trim().min(1, 'Enter the next of kin name').max(255, 'Enter a shorter name'),
    kinRelationship: z.string().trim().min(1, 'Enter the relationship').max(64, 'Enter a shorter relationship'),
    kinPhone: phoneField(),
    kinAddress: z.string().trim().min(1, 'Enter the next of kin address').max(500, 'Enter a shorter address'),
    dataProcessing: z.boolean(),
    identityVerification: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (!value.dataProcessing) {
      ctx.addIssue({ code: 'custom', path: ['dataProcessing'], message: 'Data processing consent is required' })
    }
    if (!value.identityVerification) {
      ctx.addIssue({ code: 'custom', path: ['identityVerification'], message: 'Identity verification consent is required' })
    }
  })

const representativeSchema = z.object({
  fullName: z.string().trim().min(1, 'Enter the representative name').max(255, 'Enter a shorter name'),
  phoneNumber: phoneField(),
  email: optionalEmail(),
  position: z.string().trim().min(1, 'Enter the position').max(128, 'Enter a shorter position'),
})

export const smeProfileSchema = z
  .object({
    registeredBusinessName: z.string().trim().min(1, 'Enter the registered business name').max(255, 'Enter a shorter name'),
    tradingName: z.string().trim().max(255, 'Enter a shorter trading name'),
    cacRegistrationNumber: z.string().trim().min(1, 'Enter the CAC registration number').max(20, 'Enter a shorter CAC number'),
    businessType: z.enum([
      'SOLE_PROPRIETORSHIP',
      'PARTNERSHIP',
      'LIMITED_LIABILITY',
      'PUBLIC_LIMITED',
      'INCORPORATED_TRUSTEE',
      'COOPERATIVE',
    ]),
    businessSector: z.string().trim().min(1, 'Enter the business sector').max(128, 'Enter a shorter sector'),
    yearsInOperation: z.string().trim().regex(/^\d{1,3}$/, 'Enter the years in operation').refine((value) => Number(value) <= 200, 'Enter a shorter operating history'),
    ...addressFields,
    annualTurnover: money,
    monthlyRevenue: money,
    operatingExpenses: money,
    taxIdentificationNumber: z.string().trim().min(1, 'Enter the tax identification number').max(32, 'Enter a shorter tax number'),
    representatives: z.array(representativeSchema).min(1, 'Add an authorised representative'),
    dataProcessing: z.boolean(),
    identityVerification: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (!value.dataProcessing) {
      ctx.addIssue({ code: 'custom', path: ['dataProcessing'], message: 'Data processing consent is required' })
    }
    if (!value.identityVerification) {
      ctx.addIssue({ code: 'custom', path: ['identityVerification'], message: 'Identity verification consent is required' })
    }
  })

export const directorSchema = z.object({
  fullName: z.string().trim().min(1, 'Enter the director name').max(255, 'Enter a shorter name'),
  dateOfBirth: dateValue,
  phoneNumber: phoneField(),
  email: optionalEmail(),
  position: z.string().trim().max(128, 'Enter a shorter position'),
  bvn: identityNumber,
  nin: optionalIdentity(),
})

export const beneficialOwnerSchema = z.object({
  fullName: z.string().trim().min(1, 'Enter the beneficial owner name').max(255, 'Enter a shorter name'),
  dateOfBirth: dateValue,
  phoneNumber: phoneField(),
  email: optionalEmail(),
  ownershipPercentage: z
    .string()
    .trim()
    .regex(/^\d{1,3}(\.\d{1,2})?$/, 'Enter an ownership percentage')
    .refine((value) => {
      const amount = Number(value)
      return amount >= 0.01 && amount <= 100
    }, 'Enter a percentage from 0.01 to 100'),
  bvn: identityNumber,
  nin: optionalIdentity(),
})

const bankCodes = BANKS.map((bank) => bank.code)

export const accountSchema = z
  .object({
    bankCode: z.string().trim().min(1, 'Select a bank'),
    otherBankCode: z.string().trim(),
    accountNumber: z.string().trim().regex(/^\d{10}$/, 'Enter the 10-digit account number'),
  })
  .superRefine((value, ctx) => {
    if (value.bankCode === 'OTHER') {
      if (!/^\d{3,6}$/.test(value.otherBankCode)) {
        ctx.addIssue({ code: 'custom', path: ['otherBankCode'], message: 'Enter a bank code of 3 to 6 digits' })
      }
      return
    }
    if (!bankCodes.includes(value.bankCode as (typeof BANKS)[number]['code'])) {
      ctx.addIssue({ code: 'custom', path: ['bankCode'], message: 'Select a bank' })
    }
  })

export const updateCustomerSchema = z
  .object({
    displayName: z.string().trim().min(1, 'Enter the customer name').max(255, 'Enter a shorter name'),
    email: emailField(),
    phoneNumber: phoneField(),
    category: z.enum(['RETAIL', 'MICRO', 'SMALL', 'MEDIUM', 'CORPORATE']),
    branchId: z.string().trim().refine((value) => isUuid(value), 'Enter a branch id'),
    status: z.enum(['PENDING', 'ACTIVE', 'INACTIVE', 'BLACKLISTED']),
    blacklistReason: z.string().trim().max(500, 'Enter a shorter reason'),
    riskClassification: z.enum(['', 'LOW', 'MEDIUM', 'HIGH', 'UNACCEPTABLE']),
    kycVerified: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.status === 'ACTIVE' && !value.kycVerified) {
      ctx.addIssue({
        code: 'custom',
        path: ['status'],
        message: 'KYC must be verified before the customer can be activated',
      })
    }
    if (value.status === 'BLACKLISTED' && value.blacklistReason.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['blacklistReason'], message: 'A blacklist reason is required' })
    }
  })

export type RegistrationFormValues = z.infer<typeof registrationSchema>
export type IndividualFormValues = z.infer<typeof individualProfileSchema>
export type SmeFormValues = z.infer<typeof smeProfileSchema>
export type DirectorFormValues = z.infer<typeof directorSchema>
export type BeneficialOwnerFormValues = z.infer<typeof beneficialOwnerSchema>
export type AccountFormValues = z.infer<typeof accountSchema>
export type UpdateCustomerFormValues = z.infer<typeof updateCustomerSchema>
