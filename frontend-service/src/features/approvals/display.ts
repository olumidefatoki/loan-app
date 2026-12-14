import { formatMoney } from '../../utils/money'
import { asDecimal } from './decimals'
import type { DecimalValue } from './types'

export const PLATFORM_CURRENCY = 'NGN'

export type Figure = {
  label: string
  value: string
}

export function textOr(value: string | number | null | undefined, fallback = 'Not supplied'): string {
  if (value == null) {
    return fallback
  }
  const text = String(value).trim()
  return text.length === 0 ? fallback : text
}

export function formatWhen(value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString()
}

export function moneyText(value: DecimalValue | undefined, currency = PLATFORM_CURRENCY): string {
  const text = asDecimal(value)
  if (!text) {
    return 'Not supplied'
  }
  return formatMoney(text, currency)
}

export function rateText(value: DecimalValue | undefined): string {
  const text = asDecimal(value)
  if (!text) {
    return 'Not supplied'
  }
  return `${text}%`
}

export function yesNo(value: boolean | null | undefined): string {
  if (value == null) {
    return 'Not supplied'
  }
  return value ? 'Yes' : 'No'
}

export function stageLabel(stage: string | null | undefined): string {
  if (!stage) {
    return 'Not supplied'
  }
  return stage
    .toLowerCase()
    .split('_')
    .map((part) => (part.length > 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ')
}

export function tenorText(tenure: number | null | undefined, unit: string | null | undefined): string {
  if (tenure == null) {
    return 'Not supplied'
  }
  return unit ? `${tenure} ${stageLabel(unit)}` : String(tenure)
}

export const DECISION_LABELS: Record<string, string> = {
  approve: 'Approve',
  reject: 'Reject',
  return: 'Return for correction',
  'request-information': 'Request additional information',
  delegate: 'Refer to another approver',
}
