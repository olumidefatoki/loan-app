import { ApiRequestError } from '../../services/apiError'
import { asDecimal, compareDecimal } from './decimals'
import type { ApprovalLevel, DecimalValue, Delegation, MatrixVersion } from './types'

export const OPEN_STATUSES = ['PENDING', 'INFORMATION_REQUESTED'] as const

export type DecisionAction = 'approve' | 'reject' | 'return' | 'request-information' | 'delegate'

export type AmountLevel = {
  stage: string | null
  sequence: number | null
  minAmount: DecimalValue
  maxAmount: DecimalValue
}

export type DecisionGate = {
  status: string | null | undefined
  actorId: string | null | undefined
  requestedBy: string | null | undefined
  permissions: readonly string[] | undefined
  roles: readonly string[] | undefined
  stageKnown: boolean
  stageRole: string | null
  limitsKnown: boolean
  limitCoversAmount: boolean
}

export type DecisionAvailability = {
  actions: DecisionAction[]
  blockedReason: string | null
}

const ACTION_ORDER: DecisionAction[] = ['approve', 'reject', 'return', 'request-information', 'delegate']

export function isDecisionAction(value: string): value is DecisionAction {
  return ACTION_ORDER.some((action) => action === value)
}

export function isOpenStatus(status: string | null | undefined): boolean {
  return OPEN_STATUSES.some((item) => item === status)
}

/** The approval service requires a comment on every decision, return, referral, and information request. */
export function commentRequired(): true {
  return true
}

export function isConcurrentConflict(error: unknown): boolean {
  return error instanceof ApiRequestError && error.status === 409
}

function has(permissions: readonly string[] | undefined, permission: string): boolean {
  return Boolean(permissions?.includes(permission))
}

export function decisionActions(gate: DecisionGate): DecisionAvailability {
  if (!isOpenStatus(gate.status)) {
    return { actions: [], blockedReason: 'This approval is closed.' }
  }
  if (gate.actorId && gate.requestedBy && gate.actorId === gate.requestedBy) {
    return { actions: [], blockedReason: 'You requested this approval, so you cannot decide it.' }
  }
  if (gate.stageKnown && !gate.stageRole) {
    return { actions: [], blockedReason: 'This stage is not on the matrix version for this approval.' }
  }
  if (gate.stageKnown && gate.stageRole && !(gate.roles ?? []).includes(gate.stageRole)) {
    return {
      actions: [],
      blockedReason: `Your roles do not include ${gate.stageRole}, which this stage requires.`,
    }
  }
  if (gate.limitsKnown && !gate.limitCoversAmount) {
    return { actions: [], blockedReason: 'No delegated limit covers this amount for you.' }
  }
  const permitted = new Set<DecisionAction>()
  const canApprove = has(gate.permissions, 'LOAN_APPROVE')
  const canReject = has(gate.permissions, 'LOAN_REJECT')
  if (canApprove) {
    permitted.add('approve')
  }
  if (canReject) {
    permitted.add('reject')
  }
  if (canApprove || canReject) {
    permitted.add('return')
    permitted.add('request-information')
  }
  if (has(gate.permissions, 'APPROVAL_DELEGATE') || canApprove) {
    permitted.add('delegate')
  }
  const actions = ACTION_ORDER.filter((action) => permitted.has(action))
  if (actions.length === 0) {
    return { actions: [], blockedReason: 'Your role does not include an approval action for this stage.' }
  }
  return { actions, blockedReason: null }
}

function atLeast(amount: string, floor: DecimalValue): boolean {
  const bound = asDecimal(floor)
  if (!bound) {
    return true
  }
  const comparison = compareDecimal(amount, bound)
  return Number.isFinite(comparison) && comparison >= 0
}

function atMost(amount: string, ceiling: DecimalValue): boolean {
  const bound = asDecimal(ceiling)
  if (!bound) {
    return true
  }
  const comparison = compareDecimal(amount, bound)
  return Number.isFinite(comparison) && comparison <= 0
}

/**
 * Stages required for an amount. Mirrors the approval service:
 * stop at the first level whose band contains the amount, and keep earlier levels at or above their floor.
 * Returns null when the amount cannot be read, and an empty list when no level covers it.
 */
export function requiredLevels<T extends AmountLevel>(levels: readonly T[], amount: string): T[] | null {
  if (!Number.isFinite(compareDecimal(amount, '0'))) {
    return null
  }
  const ordered = [...levels].sort((left, right) => (left.sequence ?? 0) - (right.sequence ?? 0))
  let cover = -1
  for (let index = 0; index < ordered.length; index += 1) {
    const level = ordered[index]
    if (level && atLeast(amount, level.minAmount) && atMost(amount, level.maxAmount)) {
      cover = index
      break
    }
  }
  if (cover < 0) {
    return []
  }
  const required: T[] = []
  for (let index = 0; index <= cover; index += 1) {
    const level = ordered[index]
    if (level && atLeast(amount, level.minAmount)) {
      required.push(level)
    }
  }
  return required
}

export function pendingLevels<T extends AmountLevel>(required: readonly T[], stageSequence: number | null): T[] {
  if (stageSequence == null) {
    return [...required]
  }
  return required.filter((level) => (level.sequence ?? 0) > stageSequence)
}

export function versionForApproval(versions: readonly MatrixVersion[] | null | undefined, versionId: string | null): MatrixVersion | null {
  if (!versionId) {
    return null
  }
  return versions?.find((version) => version.id === versionId) ?? null
}

export function levelForStage(levels: readonly ApprovalLevel[] | null | undefined, stage: string | null): ApprovalLevel | null {
  if (!stage) {
    return null
  }
  return levels?.find((level) => level.stage === stage) ?? null
}

export function editableVersion(versions: readonly MatrixVersion[] | null | undefined): MatrixVersion | null {
  const list = versions ?? []
  return list.find((version) => version.status === 'DRAFT') ?? list.find((version) => version.status === 'ACTIVE') ?? list[0] ?? null
}

export function applicableLimits(
  limits: readonly Delegation[],
  actorId: string,
  stage: string | null,
  roleCode: string | null,
  approvalId: string,
): Delegation[] {
  return limits.filter((limit) => {
    if (!limit.active || limit.userId !== actorId) {
      return false
    }
    if (stage && limit.stage && limit.stage !== stage) {
      return false
    }
    if (roleCode && limit.roleCode && limit.roleCode !== roleCode) {
      return false
    }
    if (limit.approvalId && limit.approvalId !== approvalId) {
      return false
    }
    return true
  })
}

export function limitCoversAmount(limits: readonly Delegation[], amount: string | null): boolean {
  if (!amount || !Number.isFinite(compareDecimal(amount, '0'))) {
    return false
  }
  return limits.some((limit) => {
    const ceiling = asDecimal(limit.maxAmount)
    if (!ceiling) {
      return false
    }
    const comparison = compareDecimal(amount, ceiling)
    return Number.isFinite(comparison) && comparison <= 0
  })
}
