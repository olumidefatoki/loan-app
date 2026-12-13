import { CONSENT_VERSION, composeName, incorporationDateFromYears, toInternationalPhone } from './labels'
import type {
  AccountVerifyInput,
  AddressInput,
  BeneficialOwnerInput,
  ConsentInput,
  CreateCustomerInput,
  CustomerCategory,
  CustomerType,
  DirectorInput,
  IndividualProfileInput,
  RepresentativeInput,
  SmeProfileInput,
  UpdateCustomerInput,
} from './types'
import type {
  AccountFormValues,
  BeneficialOwnerFormValues,
  DirectorFormValues,
  IndividualFormValues,
  RegistrationFormValues,
  SmeFormValues,
  UpdateCustomerFormValues,
} from './schemas'

function consents(): ConsentInput[] {
  return [
    { type: 'DATA_PROCESSING', granted: true, version: CONSENT_VERSION },
    { type: 'IDENTITY_VERIFICATION', granted: true, version: CONSENT_VERSION },
  ]
}

function address(line1: string, line2: string, city: string, state: string, postalCode: string): AddressInput {
  return {
    line1: line1.trim(),
    line2: line2.trim() || undefined,
    city: city.trim(),
    state,
    countryCode: 'NG',
    postalCode: postalCode.trim() || undefined,
  }
}

function optional(value: string): string | undefined {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

export function registrationPayload(values: RegistrationFormValues): CreateCustomerInput {
  const customerType = values.customerType as CustomerType
  const displayName =
    customerType === 'INDIVIDUAL'
      ? composeName(values.firstName, values.middleName, values.lastName)
      : values.businessName.trim()
  return {
    customerType,
    category: optional(values.category) as CustomerCategory | undefined,
    branchId: values.branchId.trim(),
    displayName,
    email: values.email.trim(),
    phoneNumber: toInternationalPhone(values.phoneNumber),
    consents: consents(),
  }
}

export function individualPayload(values: IndividualFormValues): IndividualProfileInput {
  return {
    fullName: composeName(values.firstName, values.middleName, values.lastName),
    dateOfBirth: values.dateOfBirth,
    phoneNumber: toInternationalPhone(values.phoneNumber),
    email: values.email.trim(),
    bvn: values.bvn.trim(),
    nin: values.nin.trim(),
    residentialAddress: address(values.line1, values.line2, values.lga, values.state, values.postalCode),
    employmentStatus: values.employmentStatus,
    employerName: optional(values.employerName),
    occupation: optional(values.occupation),
    monthlyIncome: values.monthlyIncome.trim(),
    monthlyExpenses: values.monthlyExpenses.trim(),
    nextOfKin: {
      fullName: values.kinName.trim(),
      relationship: values.kinRelationship.trim(),
      phoneNumber: toInternationalPhone(values.kinPhone),
      address: values.kinAddress.trim(),
    },
    consents: consents(),
  }
}

export function smePayload(values: SmeFormValues, today = new Date()): SmeProfileInput {
  const representatives: RepresentativeInput[] = values.representatives.map((person) => ({
    fullName: person.fullName.trim(),
    phoneNumber: toInternationalPhone(person.phoneNumber),
    email: optional(person.email),
    position: person.position.trim(),
  }))
  return {
    registeredBusinessName: values.registeredBusinessName.trim(),
    tradingName: optional(values.tradingName),
    cacRegistrationNumber: values.cacRegistrationNumber.trim(),
    businessType: values.businessType,
    businessSector: values.businessSector.trim(),
    incorporationDate: incorporationDateFromYears(Number(values.yearsInOperation), today),
    businessAddress: address(values.line1, values.line2, values.lga, values.state, values.postalCode),
    annualTurnover: values.annualTurnover.trim(),
    monthlyRevenue: values.monthlyRevenue.trim(),
    operatingExpenses: values.operatingExpenses.trim(),
    taxIdentificationNumber: values.taxIdentificationNumber.trim(),
    authorisedRepresentatives: representatives,
    consents: consents(),
  }
}

export function directorPayload(values: DirectorFormValues): DirectorInput {
  return {
    fullName: values.fullName.trim(),
    dateOfBirth: values.dateOfBirth,
    phoneNumber: toInternationalPhone(values.phoneNumber),
    email: optional(values.email),
    position: optional(values.position),
    bvn: values.bvn.trim(),
    nin: optional(values.nin),
  }
}

export function ownerPayload(values: BeneficialOwnerFormValues): BeneficialOwnerInput {
  return {
    fullName: values.fullName.trim(),
    dateOfBirth: values.dateOfBirth,
    phoneNumber: toInternationalPhone(values.phoneNumber),
    email: optional(values.email),
    ownershipPercentage: values.ownershipPercentage.trim(),
    bvn: values.bvn.trim(),
    nin: optional(values.nin),
  }
}

export function accountPayload(values: AccountFormValues): AccountVerifyInput {
  const bankCode = values.bankCode === 'OTHER' ? values.otherBankCode.trim() : values.bankCode
  return {
    bankCode,
    accountNumber: values.accountNumber.trim(),
  }
}

export function updatePayload(values: UpdateCustomerFormValues): UpdateCustomerInput {
  const status = values.status
  return {
    displayName: values.displayName.trim(),
    email: values.email.trim(),
    phoneNumber: toInternationalPhone(values.phoneNumber),
    category: values.category,
    branchId: values.branchId.trim(),
    status,
    blacklistReason: status === 'BLACKLISTED' ? values.blacklistReason.trim() : undefined,
    riskClassification: optional(values.riskClassification) as UpdateCustomerInput['riskClassification'],
  }
}
