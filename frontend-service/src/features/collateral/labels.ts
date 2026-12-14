import type { CollateralType } from './types'

export type Option = {
  value: string
  label: string
}

export const COLLATERAL_TYPES: readonly Option[] = [
  { value: 'LAND', label: 'Land' },
  { value: 'RESIDENTIAL_PROPERTY', label: 'Residential building' },
  { value: 'COMMERCIAL_PROPERTY', label: 'Commercial building' },
  { value: 'VEHICLE', label: 'Vehicle' },
  { value: 'EQUIPMENT', label: 'Equipment' },
  { value: 'MACHINERY', label: 'Machinery' },
  { value: 'INVENTORY', label: 'Inventory' },
  { value: 'FIXED_DEPOSIT', label: 'Fixed deposit' },
  { value: 'RECEIVABLES', label: 'Receivables' },
  { value: 'OTHER', label: 'Other approved asset' },
]

/** Policy lending ratios published by the collateral service. The service still decides the accepted ratio. */
export const POLICY_LENDING_RATIO: Record<CollateralType, string> = {
  LAND: '0.50',
  RESIDENTIAL_PROPERTY: '0.70',
  COMMERCIAL_PROPERTY: '0.60',
  VEHICLE: '0.50',
  EQUIPMENT: '0.50',
  MACHINERY: '0.45',
  INVENTORY: '0.40',
  FIXED_DEPOSIT: '0.90',
  RECEIVABLES: '0.50',
  OTHER: '0.40',
}

const INSURANCE_OPTIONAL = new Set<CollateralType>(['LAND', 'INVENTORY', 'FIXED_DEPOSIT', 'OTHER'])

export function insuranceOptional(type: string): boolean {
  return INSURANCE_OPTIONAL.has(type as CollateralType)
}

export const VERIFICATION_STATUSES: readonly Option[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_REVIEW', label: 'In review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'RELEASED', label: 'Released' },
]

export const DOCUMENT_CODES: readonly Option[] = [
  { value: 'TITLE', label: 'Title' },
  { value: 'VALUATION_REPORT', label: 'Valuation report' },
  { value: 'INSURANCE_POLICY', label: 'Insurance policy' },
  { value: 'LEGAL_OPINION', label: 'Legal opinion' },
  { value: 'SEARCH_REPORT', label: 'Search report' },
  { value: 'PHOTOGRAPH', label: 'Photograph' },
  { value: 'OTHER', label: 'Other' },
]

export const VALUATION_KINDS: readonly Option[] = [
  { value: 'INITIAL', label: 'Initial valuation' },
  { value: 'REVALUATION', label: 'Revaluation' },
]

export const VALUATION_DECISIONS: readonly Option[] = [
  { value: 'APPROVE', label: 'Approve' },
  { value: 'REJECT', label: 'Reject' },
]

export const COLLATERAL_CHECKS: readonly Option[] = [
  { value: 'OWNERSHIP', label: 'Ownership' },
  { value: 'DOCUMENTS', label: 'Documents' },
  { value: 'LEGAL', label: 'Legal' },
  { value: 'INSURANCE', label: 'Insurance' },
  { value: 'ENCUMBRANCE', label: 'Encumbrance' },
  { value: 'APPROVE', label: 'Approve collateral' },
  { value: 'REJECT', label: 'Reject collateral' },
]

export const CHECK_OUTCOMES: Record<string, readonly Option[]> = {
  OWNERSHIP: [
    { value: 'VERIFIED', label: 'Verified' },
    { value: 'FAILED', label: 'Failed' },
  ],
  DOCUMENTS: [
    { value: 'VERIFIED', label: 'Verified' },
    { value: 'FAILED', label: 'Failed' },
  ],
  LEGAL: [
    { value: 'VERIFIED', label: 'Verified' },
    { value: 'FAILED', label: 'Failed' },
  ],
  INSURANCE: [
    { value: 'VERIFIED', label: 'Verified' },
    { value: 'FAILED', label: 'Failed' },
    { value: 'NOT_REQUIRED', label: 'Not required' },
  ],
  ENCUMBRANCE: [
    { value: 'CLEAR', label: 'Clear' },
    { value: 'ENCUMBERED', label: 'Encumbered' },
  ],
}

export const EMPLOYMENT_STATUSES: readonly Option[] = [
  { value: 'EMPLOYED', label: 'Employed' },
  { value: 'SELF_EMPLOYED', label: 'Self-employed' },
  { value: 'UNEMPLOYED', label: 'Unemployed' },
  { value: 'RETIRED', label: 'Retired' },
  { value: 'STUDENT', label: 'Student' },
]

export const GUARANTOR_DECISIONS: readonly Option[] = [
  { value: 'VERIFY', label: 'Verify identity' },
  { value: 'REJECT', label: 'Reject' },
]

export const GUARANTEE_DECISIONS: readonly Option[] = [
  { value: 'ACCEPT', label: 'Accept guarantee' },
  { value: 'REJECT', label: 'Reject guarantee' },
]

export const GUARANTOR_DOCUMENTS: readonly Option[] = [
  { value: 'GUARANTEE_AGREEMENT', label: 'Guarantee agreement' },
  { value: 'IDENTITY', label: 'Identity' },
  { value: 'INCOME_EVIDENCE', label: 'Income evidence' },
  { value: 'CONSENT', label: 'Consent' },
  { value: 'OTHER', label: 'Other' },
]

const ACTION_LABELS: Record<string, string> = {
  COLLATERAL_CREATED: 'Collateral registered',
  COLLATERAL_UPDATED: 'Collateral updated',
  COLLATERAL_DOCUMENT_STORED: 'Document stored',
  COLLATERAL_VALUATION_SUBMITTED: 'Valuation submitted',
  COLLATERAL_VALUATION_DECIDED: 'Valuation decided',
  COLLATERAL_VERIFIED: 'Collateral verification recorded',
  COLLATERAL_ALLOCATED: 'Collateral allocated',
  COLLATERAL_RELEASED: 'Collateral released',
  GUARANTOR_CREATED: 'Guarantor registered',
  GUARANTOR_DOCUMENT_STORED: 'Guarantor document stored',
  GUARANTOR_VERIFIED: 'Guarantor verification recorded',
  GUARANTOR_ACCEPTANCE_DECIDED: 'Guarantee acceptance decided',
  GUARANTOR_LINKED: 'Guarantor linked to an application',
}

export function optionLabel(options: readonly Option[], value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  return options.find((option) => option.value === value)?.label ?? labelOf(value)
}

export function labelOf(value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  if (ACTION_LABELS[value]) {
    return ACTION_LABELS[value]
  }
  return value
    .toLowerCase()
    .split('_')
    .map((part) => (part.length > 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ')
}

export function employerRequired(status: string): boolean {
  return status === 'EMPLOYED' || status === 'SELF_EMPLOYED'
}
