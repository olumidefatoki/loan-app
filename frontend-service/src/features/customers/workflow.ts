import type { Customer, CustomerDocument, DocumentType, KycDetail } from './types'

export type OnboardingStage =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'VERIFICATION_PENDING'
  | 'INFORMATION_REQUESTED'
  | 'APPROVED'
  | 'REJECTED'

export const STAGE_LABEL: Record<OnboardingStage, string> = {
  DRAFT: 'Draft onboarding',
  SUBMITTED: 'Submitted onboarding',
  VERIFICATION_PENDING: 'Verification pending',
  INFORMATION_REQUESTED: 'Additional information requested',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
}

const INDIVIDUAL_DOCUMENTS: DocumentType[] = ['IDENTITY', 'PROOF_OF_ADDRESS']
const SME_DOCUMENTS: DocumentType[] = ['CAC', 'PROOF_OF_ADDRESS', 'DIRECTOR_IDENTIFICATION']

export const OPTIONAL_DOCUMENTS: Record<'INDIVIDUAL' | 'SME', DocumentType[]> = {
  INDIVIDUAL: ['PAYSLIP', 'BANK_STATEMENT'],
  SME: ['FINANCIAL_STATEMENT', 'BANK_STATEMENT', 'BOARD_RESOLUTION'],
}

export function requiredDocuments(customerType: string | null | undefined): DocumentType[] {
  return customerType === 'SME' ? SME_DOCUMENTS : INDIVIDUAL_DOCUMENTS
}

export function profilePresent(customer: Customer): boolean {
  return customer.customerType === 'SME' ? customer.sme != null : customer.individual != null
}

export function onboardingStage(customer: Customer, kyc: KycDetail | null): OnboardingStage {
  const status = kyc?.kycStatus ?? customer.kycStatus
  if (status === 'VERIFIED') {
    return 'APPROVED'
  }
  if (status === 'FAILED') {
    return 'REJECTED'
  }
  if (status === 'REVIEW') {
    const checks = kyc?.checks ?? []
    const timedOut = checks.some((check) => check.outcome === 'TIMED_OUT')
    const failed = checks.some((check) => check.outcome === 'FAILED')
    if (timedOut && !failed) {
      return 'VERIFICATION_PENDING'
    }
    return 'INFORMATION_REQUESTED'
  }
  if (!profilePresent(customer)) {
    return 'DRAFT'
  }
  return 'SUBMITTED'
}

export function kycGaps(customer: Customer, documents: CustomerDocument[]): string[] {
  const gaps: string[] = []
  const present = profilePresent(customer)
  if (!present) {
    gaps.push(customer.customerType === 'SME' ? 'An SME profile is required before KYC' : 'An individual profile is required before KYC')
  }
  const addressType = customer.customerType === 'SME' ? 'BUSINESS' : 'RESIDENTIAL'
  const hasAddress = (customer.addresses ?? []).some((address) => address.addressType === addressType)
  if (!hasAddress) {
    gaps.push(customer.customerType === 'SME' ? 'A current business address is required before KYC' : 'A current residential address is required before KYC')
  }
  if (customer.customerType === 'SME') {
    if ((customer.directors ?? []).length < 1) {
      gaps.push('At least one director is required')
    }
    if ((customer.beneficialOwners ?? []).length < 1) {
      gaps.push('Beneficial ownership information must be retained')
    }
    if ((customer.authorisedRepresentatives ?? []).length < 1) {
      gaps.push('An SME customer needs at least one authorised representative')
    }
  }
  const uploaded = new Set(documents.map((document) => document.documentType))
  for (const type of requiredDocuments(customer.customerType)) {
    if (!uploaded.has(type)) {
      gaps.push(documentGap(type))
    }
  }
  return gaps
}

function documentGap(type: DocumentType): string {
  switch (type) {
    case 'IDENTITY':
      return 'An identity document is required'
    case 'PROOF_OF_ADDRESS':
      return 'Proof of address is required'
    case 'CAC':
      return 'A CAC document is required'
    case 'DIRECTOR_IDENTIFICATION':
      return 'Director identification is required'
    default:
      return `${type} is required`
  }
}

export type WorkflowLink = {
  label: string
  to: string
  complete: boolean
}

export function workflowLinks(customerId: string, customer: Customer, documents: CustomerDocument[], kyc: KycDetail | null): WorkflowLink[] {
  const onboarding =
    customer.customerType === 'SME'
      ? `/staff/customers/${customerId}/onboarding/sme`
      : `/staff/customers/${customerId}/onboarding/individual`
  const uploaded = new Set(documents.map((document) => document.documentType))
  const documentsComplete = requiredDocuments(customer.customerType).every((type) => uploaded.has(type))
  const identityStarted = (kyc?.kycStatus ?? customer.kycStatus) !== 'NOT_STARTED'
  const screeningComplete = identityStarted
  const reviewReady = identityStarted
  const approved = (kyc?.kycStatus ?? customer.kycStatus) === 'VERIFIED'
  return [
    { label: 'Customer information', to: onboarding, complete: profilePresent(customer) },
    { label: 'Document upload', to: `/staff/customers/${customerId}/documents`, complete: documentsComplete },
    { label: 'Identity verification', to: `/staff/kyc/${customerId}`, complete: identityStarted },
    { label: 'Screening', to: `/staff/kyc/${customerId}/screening`, complete: screeningComplete },
    { label: 'Review', to: `/staff/kyc/${customerId}`, complete: reviewReady },
    { label: 'Approval', to: `/staff/kyc/${customerId}/decision`, complete: approved },
  ]
}

export function checksOfType(kyc: KycDetail | null, checkType: string) {
  return (kyc?.checks ?? []).filter((check) => check.checkType === checkType)
}
