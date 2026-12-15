export const OPEN_CASE_STATUSES = ['OPEN', 'ASSIGNED', 'IN_REVIEW', 'ESCALATED'] as const
export const NOTE_REQUIRED_TYPES = ['AML', 'SANCTIONS', 'PEP'] as const

const IDENTITY_DIGITS = /\d{11}/
const IDENTITY_WORD = /\b(?:bvn|nin)\b/i

export function containsIdentityNumber(value: string): boolean {
  return IDENTITY_DIGITS.test(value) || IDENTITY_WORD.test(value)
}

export function isOpenComplianceCase(status: string | null | undefined): boolean {
  return status != null && (OPEN_CASE_STATUSES as readonly string[]).includes(status)
}

export function hasInvestigationNote(activities: readonly { activityType: string | null }[]): boolean {
  return activities.some((item) => item.activityType === 'NOTE')
}

type ResolutionInput = {
  status: string | null
  caseType: string | null
  openedBy: string | null
  actorId: string | null
  activities: readonly { activityType: string | null }[]
  canDecide: boolean
}

/** Mirrors the compliance service decision checks so the form is not offered when the bank will reject it. */
export function resolutionBlock(input: ResolutionInput): string | null {
  if (!input.canDecide) {
    return 'Your role can review this case. A decision needs compliance decision permission, and the bank still checks the officer.'
  }
  if (!isOpenComplianceCase(input.status)) {
    return 'This case is already decided. The decision and notes stay on the record.'
  }
  if (input.openedBy && input.actorId && input.openedBy === input.actorId) {
    return 'A different officer must decide this case.'
  }
  if (
    input.caseType &&
    (NOTE_REQUIRED_TYPES as readonly string[]).includes(input.caseType) &&
    !hasInvestigationNote(input.activities)
  ) {
    return input.caseType === 'SANCTIONS'
      ? 'Potential sanctions matches cannot be cleared or rejected without an investigation note.'
      : 'This case needs an investigation note before a decision.'
  }
  return null
}

export function manageBlock(open: boolean, canManage: boolean): string | null {
  if (!canManage) {
    return 'Your role can view this case. Assigning, notes, and escalation need compliance management, and the bank still checks the officer.'
  }
  if (!open) {
    return 'This case is already decided. Further notes and escalation are rejected.'
  }
  return null
}
