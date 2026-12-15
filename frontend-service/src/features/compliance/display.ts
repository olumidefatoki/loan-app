import { redactLongNumbers } from '../../utils/sensitive'
import { formatDate, formatWhen, textOr, type Figure } from '../loan-servicing/display'
import { labelOf } from './labels'
import type { ComplianceCase } from './types'

export { formatDate, formatWhen, textOr }
export type { Figure }

export function countText(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) {
    return 'Not supplied'
  }
  return new Intl.NumberFormat('en-NG').format(value)
}

export function safeText(value: string | null | undefined, fallback = 'Not supplied'): string {
  const text = textOr(value, fallback)
  if (text === fallback) {
    return text
  }
  return redactLongNumbers(text)
}

export function caseFigures(complianceCase: ComplianceCase): Figure[] {
  return [
    { label: 'Case reference', value: textOr(complianceCase.reference) },
    { label: 'Case type', value: labelOf(complianceCase.caseType) },
    { label: 'Status', value: labelOf(complianceCase.status) },
    { label: 'Risk classification', value: labelOf(complianceCase.riskClassification) },
    { label: 'Decision', value: labelOf(complianceCase.decision) },
    { label: 'Assignee', value: textOr(complianceCase.assigneeId) },
    { label: 'Customer id', value: textOr(complianceCase.customerId) },
    { label: 'Alert id', value: textOr(complianceCase.alertId) },
    { label: 'Opened', value: formatWhen(complianceCase.openedAt) },
    { label: 'Evidence retained until', value: formatWhen(complianceCase.evidenceRetainedUntil) },
    { label: 'Summary', value: safeText(complianceCase.summary) },
  ]
}
