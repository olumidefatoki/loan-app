import { formatMoney } from '../../utils/money'
import { maskEmail, maskValue } from '../../utils/mask'

export const CONSENT_VERSION = '2026-01'
export const DOCUMENT_MAX_BYTES = 10_485_760
export const ACCEPTED_DOCUMENT_TYPES = 'application/pdf,image/jpeg,image/png'

export const NIGERIAN_STATES = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'Federal Capital Territory',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
] as const

export const BANKS = [
  { code: '044', name: 'Access Bank' },
  { code: '058', name: 'Guaranty Trust Bank' },
  { code: '011', name: 'First Bank' },
  { code: '033', name: 'United Bank for Africa' },
  { code: '057', name: 'Zenith Bank' },
  { code: '070', name: 'Fidelity Bank' },
  { code: '214', name: 'First City Monument Bank' },
  { code: '032', name: 'Union Bank' },
  { code: '035', name: 'Wema Bank' },
  { code: '221', name: 'Stanbic IBTC Bank' },
  { code: '050', name: 'Ecobank' },
  { code: '030', name: 'Heritage Bank' },
  { code: '082', name: 'Keystone Bank' },
  { code: '076', name: 'Polaris Bank' },
  { code: '101', name: 'Providus Bank' },
  { code: '232', name: 'Sterling Bank' },
] as const

const LABELS: Record<string, string> = {
  INDIVIDUAL: 'Individual',
  SME: 'SME',
  PENDING: 'Pending',
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  BLACKLISTED: 'Blacklisted',
  RETAIL: 'Retail',
  MICRO: 'Micro',
  SMALL: 'Small',
  MEDIUM: 'Medium',
  CORPORATE: 'Corporate',
  NOT_STARTED: 'Not started',
  VERIFIED: 'Verified',
  FAILED: 'Failed',
  REVIEW: 'Review',
  LOW: 'Low',
  HIGH: 'High',
  UNACCEPTABLE: 'Unacceptable',
  EMPLOYED: 'Employed',
  SELF_EMPLOYED: 'Self-employed',
  UNEMPLOYED: 'Unemployed',
  STUDENT: 'Student',
  RETIRED: 'Retired',
  SOLE_PROPRIETORSHIP: 'Sole proprietorship',
  PARTNERSHIP: 'Partnership',
  LIMITED_LIABILITY: 'Limited liability',
  PUBLIC_LIMITED: 'Public limited',
  INCORPORATED_TRUSTEE: 'Incorporated trustee',
  COOPERATIVE: 'Cooperative',
  IDENTITY: 'Identity document',
  PROOF_OF_ADDRESS: 'Proof of address',
  PAYSLIP: 'Payslip',
  BANK_STATEMENT: 'Bank statement',
  CAC: 'CAC registration',
  FINANCIAL_STATEMENT: 'Financial statement',
  BOARD_RESOLUTION: 'Board resolution',
  DIRECTOR_IDENTIFICATION: 'Director identification',
  COLLATERAL: 'Collateral',
  BVN: 'BVN',
  NIN: 'NIN',
  BANK_ACCOUNT: 'Bank account',
  PASSED: 'Passed',
  TIMED_OUT: 'Timed out',
  SANCTIONS: 'Sanctions',
  PEP: 'PEP',
  AML: 'AML',
  CLEAR: 'Clear',
  MATCH: 'Match',
  KYC_FAILURE: 'KYC failure',
  PROVIDER_TIMEOUT: 'Provider timeout',
  SANCTIONS_MATCH: 'Sanctions match',
  PEP_MATCH: 'PEP match',
  AML_RISK: 'AML risk',
  OPEN: 'Open',
  RESIDENTIAL: 'Residential',
  BUSINESS: 'Business',
  DATA_PROCESSING: 'Data processing',
  IDENTITY_VERIFICATION: 'Identity verification',
  CUSTOMER_CREATED: 'Customer created',
  CUSTOMER_UPDATED: 'Customer updated',
  CUSTOMER_PROFILE_SAVED: 'Profile saved',
  CUSTOMER_DOCUMENT_STORED: 'Document stored',
  CUSTOMER_KYC_COMPLETED: 'KYC completed',
  CUSTOMER_ACCOUNT_VERIFIED: 'Bank account verified',
  CUSTOMER_DIRECTOR_ADDED: 'Director added',
  CUSTOMER_BENEFICIAL_OWNER_ADDED: 'Beneficial owner added',
}

export function labelOf(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }
  return LABELS[value] ?? value
}

export function textOr(value: string | number | null | undefined, fallback = '—'): string {
  if (value == null) {
    return fallback
  }
  const text = String(value).trim()
  return text.length > 0 ? text : fallback
}

export function moneyText(value: string | number | null | undefined): string {
  if (value == null || value === '') {
    return '—'
  }
  const text = typeof value === 'number' ? value.toFixed(2) : value.trim()
  return formatMoney(text, 'NGN')
}

export function yesNo(value: boolean | null | undefined): string {
  if (value == null) {
    return '—'
  }
  return value ? 'Yes' : 'No'
}

export function maskedContact(email: string | null | undefined, phone: string | null | undefined): string {
  const parts = [
    email ? maskEmail(email) : null,
    phone ? maskValue(phone) : null,
  ].filter((part): part is string => Boolean(part))
  return parts.length > 0 ? parts.join(' · ') : '—'
}

export function yearsInOperation(incorporationDate: string | null | undefined, today = new Date()): string {
  if (!incorporationDate) {
    return '—'
  }
  const incorporated = new Date(`${incorporationDate}T00:00:00`)
  if (Number.isNaN(incorporated.getTime())) {
    return '—'
  }
  let years = today.getFullYear() - incorporated.getFullYear()
  const anniversary = new Date(today.getFullYear(), incorporated.getMonth(), incorporated.getDate())
  if (anniversary > today) {
    years -= 1
  }
  return years < 0 ? '—' : String(years)
}

export function toInternationalPhone(value: string): string {
  const compact = value.trim().replace(/[\s()-]/g, '')
  if (compact.startsWith('+')) {
    return compact
  }
  if (compact.startsWith('234') && compact.length >= 12) {
    return `+${compact}`
  }
  if (compact.startsWith('0') && compact.length === 11) {
    return `+234${compact.slice(1)}`
  }
  return compact
}

export function composeName(first: string, middle: string, last: string): string {
  return [first, middle, last]
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(' ')
}

export function incorporationDateFromYears(years: number, today = new Date()): string {
  const year = today.getFullYear() - years
  return `${String(year)}-01-01`
}

export function formatWhen(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium' }).format(date)
}
