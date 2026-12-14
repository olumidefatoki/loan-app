import { asDecimal } from '../loan-products/decimals'
import type { LoanProduct } from '../loan-products/types'
import { hasPermission } from '../../utils/permissions'
import type {
  Applicant,
  ApplicationConstraints,
  ApplicationPortal,
  CollateralConstraint,
  DocumentRequirement,
  IndividualFinancials,
  SmeFinancials,
} from './types'

const INFORMATION_PERMISSIONS = ['LOAN_APPLICATION_CREATE', 'LOAN_APPROVE', 'LOAN_REJECT', 'LOAN_DISBURSE'] as const

export function applicationPath(portal: ApplicationPortal, ...parts: string[]): string {
  const root = portal === 'STAFF' ? '/staff/applications' : '/customer/applications'
  return [root, ...parts.filter((part) => part.length > 0)].join('/')
}

export function applicationSections(
  portal: ApplicationPortal,
  id: string,
  editable: boolean,
): { label: string; to: string; end?: boolean }[] {
  const base = applicationPath(portal, id)
  const sections: { label: string; to: string; end?: boolean }[] = [
    { label: 'Details', to: base, end: true },
    { label: 'Status timeline', to: `${base}/history` },
    { label: 'Additional information', to: `${base}/information-request` },
  ]
  if (editable) {
    sections.push({ label: 'Continue application', to: `${base}/edit` })
  }
  if (portal === 'CUSTOMER') {
    sections.push({ label: 'Withdraw', to: `${base}/withdraw` })
  }
  return sections
}

export function canOriginateApplication(portal: ApplicationPortal, permissions: readonly string[] | undefined): boolean {
  if (portal === 'CUSTOMER') {
    return true
  }
  return hasPermission(permissions, 'LOAN_APPLICATION_CREATE')
}

export function canRequestInformation(permissions: readonly string[] | undefined): boolean {
  return INFORMATION_PERMISSIONS.some((permission) => hasPermission(permissions, permission))
}

/**
 * The API accepts changes only for a draft, or for an application the bank has returned with a correction open.
 * Any other status is left untouched and the API rejects the update.
 */
export function applicationIsEditable(status: string | null | undefined, correctionOpen: boolean | null | undefined): boolean {
  if (status === 'DRAFT') {
    return true
  }
  return status === 'DOCUMENTS_PENDING' && correctionOpen === true
}

export function customerApplicationBlockers(customer: {
  status?: string | null
  kycStatus?: string | null
  blacklisted?: boolean | null
  complianceHold?: boolean | null
}): string[] {
  const issues: string[] = []
  if (customer.blacklisted || customer.complianceHold) {
    issues.push('This customer is blocked by compliance and cannot apply.')
  }
  if (customer.status !== 'ACTIVE') {
    issues.push('Only an active customer can apply.')
  }
  if (customer.kycStatus !== 'VERIFIED') {
    issues.push('KYC must be verified before an application can be started.')
  }
  return issues
}

export function toApplicant(customer: {
  id: string
  displayName: string
  customerType: string
  status: string
  kycStatus: string
  blacklisted: boolean
  complianceHold: boolean
  customerReference?: string | null
  email?: string | null
}): Applicant {
  return {
    id: customer.id,
    displayName: customer.displayName,
    customerType: customer.customerType,
    status: customer.status,
    kycStatus: customer.kycStatus,
    blacklisted: customer.blacklisted,
    complianceHold: customer.complianceHold,
    customerReference: customer.customerReference ?? null,
    email: customer.email ?? null,
  }
}

export function productFitsCustomer(segment: string | null | undefined, customerType: string | null | undefined): boolean {
  if (!segment || !customerType) {
    return false
  }
  return segment === 'BOTH' || segment === customerType
}

export function productSecurity(
  category: string | null | undefined,
  rules: readonly { mandatory?: boolean | null }[] | null | undefined,
): 'secured' | 'unsecured' {
  if (category === 'UNSECURED') {
    return 'unsecured'
  }
  if (category === 'SECURED') {
    return 'secured'
  }
  return (rules ?? []).some((rule) => rule.mandatory) ? 'secured' : 'unsecured'
}

export function securityLabel(security: 'secured' | 'unsecured'): string {
  return security === 'secured' ? 'Secured' : 'Unsecured'
}

export function constraintsFrom(
  product: LoanProduct | null | undefined,
  segment: string | null | undefined,
): ApplicationConstraints {
  const version = product?.currentVersion
  const collateralRules: CollateralConstraint[] = (version?.collateralRules ?? []).flatMap((rule) => {
    const collateralType = rule.collateralType?.trim()
    if (!collateralType) {
      return []
    }
    return [
      {
        collateralType,
        mandatory: Boolean(rule.mandatory),
        minimumCoveragePercent: asDecimal(rule.minimumCoveragePercent),
        description: rule.description ?? null,
      },
    ]
  })
  const secured = productSecurity(product?.category, collateralRules) === 'secured'
  return {
    segment: segment === 'INDIVIDUAL' || segment === 'SME' ? segment : null,
    currencyCode: version?.currencyCode?.trim() || 'NGN',
    minimumAmount: asDecimal(version?.minimumAmount),
    maximumAmount: asDecimal(version?.maximumAmount),
    minimumTenure: version?.minimumTenure ?? null,
    maximumTenure: version?.maximumTenure ?? null,
    tenureUnit: version?.tenureUnit ?? null,
    repaymentFrequency: version?.repaymentFrequency ?? null,
    guarantorRequired: Boolean(version?.guarantorRequired),
    minimumGuarantors: version?.guarantorRequired ? Math.max(1, version.minimumGuarantors ?? 1) : 0,
    collateralRules,
    secured,
  }
}

export function missingRequiredDocuments(documents: readonly DocumentRequirement[] | null | undefined): DocumentRequirement[] {
  return (documents ?? []).filter((document) => document.required === true && document.uploaded !== true)
}

export function missingDocumentMessages(documents: readonly DocumentRequirement[] | null | undefined): string[] {
  return missingRequiredDocuments(documents).map((document) => {
    const name = document.documentName?.trim() || document.documentCode || 'A document'
    return `${name} is required`
  })
}

export function financialsCaptured(
  segment: string | null | undefined,
  financials: { individualFinancials?: IndividualFinancials | null; smeFinancials?: SmeFinancials | null },
): boolean {
  if (segment === 'INDIVIDUAL') {
    const income = financials.individualFinancials
    return Boolean(income?.monthlyIncome && income.monthlyExpenses && income.employmentStatus)
  }
  if (segment === 'SME') {
    const business = financials.smeFinancials
    return Boolean(
      business &&
        (business.annualTurnover || business.monthlyTurnover) &&
        business.operatingExpenses &&
        business.monthlyCashFlow &&
        business.businessLiabilities &&
        business.authorisedToBorrow === true &&
        business.authorisedBorrowerName?.trim(),
    )
  }
  return false
}

export function firstIncompleteStep(flags: {
  hasCustomer: boolean
  hasProduct: boolean
  hasTerms: boolean
  hasFinancials: boolean
  hasPurpose: boolean
  hasRepayment: boolean
  hasDocuments: boolean
}): number {
  if (!flags.hasCustomer) {
    return 0
  }
  if (!flags.hasProduct) {
    return 1
  }
  if (!flags.hasTerms) {
    return 2
  }
  if (!flags.hasFinancials) {
    return 3
  }
  if (!flags.hasPurpose) {
    return 4
  }
  if (!flags.hasRepayment) {
    return 5
  }
  if (!flags.hasDocuments) {
    return 6
  }
  return 7
}

export function progressOf(application: {
  customerId?: string | null
  productId?: string | null
  amount?: string | null
  tenure?: number | null
  purpose?: string | null
  repaymentFrequency?: string | null
  disbursementAccountId?: string | null
  customerSegment?: string | null
  individualFinancials?: IndividualFinancials | null
  smeFinancials?: SmeFinancials | null
  documents?: DocumentRequirement[] | null
}): number {
  return firstIncompleteStep({
    hasCustomer: Boolean(application.customerId),
    hasProduct: Boolean(application.productId),
    hasTerms: Boolean(application.amount && application.tenure != null),
    hasFinancials: financialsCaptured(application.customerSegment, application),
    hasPurpose: Boolean(application.purpose?.trim()),
    hasRepayment: Boolean(application.repaymentFrequency && application.disbursementAccountId),
    hasDocuments: missingRequiredDocuments(application.documents).length === 0,
  })
}

/** Additional information is the bank's documents-pending correction. The caller does not choose another status. */
export function informationRequestPayload(reason: string): { status: 'DOCUMENTS_PENDING'; reason: string } {
  return { status: 'DOCUMENTS_PENDING', reason: reason.trim() }
}

export function createSubmissionGuard(): { tryBegin: () => boolean; release: () => void } {
  let open = false
  return {
    tryBegin() {
      if (open) {
        return false
      }
      open = true
      return true
    },
    release() {
      open = false
    },
  }
}

type Scaled = { units: bigint; scale: number }

function toScaled(value: string): Scaled | null {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(value.trim())
  if (!match) {
    return null
  }
  const fraction = match[2] ?? ''
  return { units: BigInt(`${match[1]}${fraction}`), scale: fraction.length }
}

export function sumMoney(values: readonly string[]): string | null {
  let units = 0n
  const scale = 2
  for (const value of values) {
    const parsed = toScaled(value)
    if (!parsed || parsed.scale > scale) {
      return null
    }
    units += parsed.units * 10n ** BigInt(scale - parsed.scale)
  }
  const text = units.toString().padStart(scale + 1, '0')
  return `${text.slice(0, -scale)}.${text.slice(-scale)}`
}

/** True when covered >= amount * percent / 100, compared in integer units. */
export function meetsCoverage(amount: string, percent: string, covered: string): boolean {
  const principal = toScaled(amount)
  const rate = toScaled(percent)
  const held = toScaled(covered)
  if (!principal || !rate || !held) {
    return false
  }
  const left = held.units * 100n * 10n ** BigInt(principal.scale + rate.scale)
  const right = principal.units * rate.units * 10n ** BigInt(held.scale)
  return left >= right
}

export function applicationFileError(file: File): string | null {
  const type = file.type.toLowerCase()
  const name = file.name.toLowerCase()
  const allowedType = type === 'application/pdf' || type === 'image/jpeg' || type === 'image/png'
  const allowedName = name.endsWith('.pdf') || name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.png')
  if (!allowedType && !allowedName) {
    return 'Only PDF, JPEG, and PNG documents are accepted.'
  }
  if (file.size === 0) {
    return 'A document is required.'
  }
  if (file.size > 10 * 1024 * 1024) {
    return 'The file must be 10 MB or smaller.'
  }
  return null
}

export function eventDetails(payload: unknown): string[] {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return []
  }
  return Object.entries(payload).flatMap(([key, value]) => {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return [`${key}: ${String(value)}`]
    }
    return []
  })
}
