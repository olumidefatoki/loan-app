import { formatMoney } from '../../utils/money'
import type { DecimalValue } from './types'

export const PLATFORM_CURRENCY = 'NGN'

export type Figure = {
  label: string
  value: string
}

export function decimalText(value: DecimalValue | undefined): string | null {
  if (value == null) {
    return null
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed.length === 0 ? null : trimmed
  }
  if (!Number.isFinite(value)) {
    return null
  }
  const raw = Object.is(value, -0) ? '0' : value.toString()
  if (!/e/i.test(raw)) {
    return raw
  }
  return value.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 })
}

export function moneyText(value: DecimalValue | undefined, currency = PLATFORM_CURRENCY): string {
  const text = decimalText(value)
  if (!text) {
    return 'Not supplied'
  }
  return formatMoney(text, currency)
}

export function textOr(value: string | number | null | undefined, fallback = 'Not supplied'): string {
  if (value == null) {
    return fallback
  }
  const text = String(value).trim()
  return text.length === 0 ? fallback : text
}

export function yesNo(value: boolean | null | undefined): string {
  if (value == null) {
    return 'Not supplied'
  }
  return value ? 'Yes' : 'No'
}

export function fileBytes(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) {
    return 'Not supplied'
  }
  if (value < 1024) {
    return `${value} B`
  }
  if (value < 1024 * 1024) {
    return `${Math.round(value / 1024)} KB`
  }
  return `${(value / (1024 * 1024)).toFixed(1)} MB`
}

export function evidenceFileError(file: File): string | null {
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
