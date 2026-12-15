import { asDecimal } from '../loan-servicing/decimals'
import type { Restructuring } from '../loan-servicing/types'
import type { DecimalValue, RestructuringType } from './types'

const IDENTITY_DIGITS = /\d{11}/
const IDENTITY_WORD = /\b(?:bvn|nin)\b/i

export function containsIdentityNumber(value: string): boolean {
  return IDENTITY_DIGITS.test(value) || IDENTITY_WORD.test(value)
}

/** A ratio is shown as the report returned it. */
export function rateFigure(value: DecimalValue | undefined, defined?: boolean | null): string {
  if (defined === false) {
    return 'Not defined'
  }
  return asDecimal(value) ?? 'Not supplied'
}

export function countFigure(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) {
    return 'Not supplied'
  }
  return String(value)
}

export function pendingRestructuring(history: readonly Restructuring[]): Restructuring | null {
  return history.find((item) => item.status === 'REQUESTED' && item.id) ?? null
}

/** Previous and revised schedule versions stored with each decision, oldest version first. */
export function scheduleVersions(history: readonly Restructuring[]): number[] {
  const versions = new Set<number>()
  for (const item of history) {
    const previous = item.schedule?.previousVersion
    const next = item.schedule?.newVersion
    if (typeof previous === 'number') {
      versions.add(previous)
    }
    if (typeof next === 'number') {
      versions.add(next)
    }
  }
  return [...versions].sort((left, right) => left - right)
}

export function promiseAuditAction(action: string | null | undefined): boolean {
  return (action ?? '').includes('PROMISE')
}

export function isClosedCase(status: string | null | undefined): boolean {
  return status === 'CLOSED'
}

export function needsTenure(type: RestructuringType): boolean {
  return type === 'TENOR_EXTENSION' || type === 'FREQUENCY_CHANGE' || type === 'REVISED_AMOUNT'
}
