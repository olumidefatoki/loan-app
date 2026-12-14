export type Option = {
  value: string
  label: string
}

/** Statuses the loan application API can return. Filters use this list; the record's own status is still shown as received. */
export const APPLICATION_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'KYC_PENDING',
  'DOCUMENTS_PENDING',
  'UNDER_REVIEW',
  'CREDIT_ASSESSMENT',
  'REFERRED',
  'COMPLIANCE_HOLD',
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED',
  'OFFER_ISSUED',
  'OFFER_ACCEPTED',
  'PENDING_DISBURSEMENT',
  'DISBURSED',
  'WITHDRAWN',
  'CANCELLED',
  'EXPIRED',
] as const

export const EMPLOYMENT_STATUSES: readonly Option[] = [
  { value: '', label: 'Select employment' },
  { value: 'EMPLOYED', label: 'Employed' },
  { value: 'SELF_EMPLOYED', label: 'Self-employed' },
  { value: 'UNEMPLOYED', label: 'Unemployed' },
  { value: 'RETIRED', label: 'Retired' },
  { value: 'STUDENT', label: 'Student' },
]

export const WIZARD_STEPS = [
  { id: 'customer', label: 'Customer' },
  { id: 'product', label: 'Loan product' },
  { id: 'terms', label: 'Amount and tenor' },
  { id: 'financials', label: 'Income and finances' },
  { id: 'purpose', label: 'Loan purpose' },
  { id: 'repayment', label: 'Repayment' },
  { id: 'documents', label: 'Documents' },
  { id: 'review', label: 'Review' },
  { id: 'submit', label: 'Submit' },
] as const

export type WizardStepId = (typeof WIZARD_STEPS)[number]['id']

export function optionLabel(options: readonly Option[], value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  return options.find((option) => option.value === value)?.label ?? value
}

export function statusLabel(status: string | null | undefined): string {
  if (!status) {
    return 'Not supplied'
  }
  return status
    .toLowerCase()
    .split('_')
    .map((part) => (part.length > 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ')
}
