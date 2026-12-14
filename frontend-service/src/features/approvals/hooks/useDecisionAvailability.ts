import { asDecimal } from '../decimals'
import { useApprovalWorkspace } from './approval-context'
import {
  applicableLimits,
  decisionActions,
  levelForStage,
  limitCoversAmount,
  versionForApproval,
  type DecisionAvailability,
} from '../workflow'
import type { ApprovalLevel, Delegation, MatrixVersion } from '../types'

export type DecisionAvailabilityState = {
  availability: DecisionAvailability
  version: MatrixVersion | null
  level: ApprovalLevel | null
  limits: Delegation[]
  limitsKnown: boolean
  waiting: boolean
}

export function useDecisionAvailability(): DecisionAvailabilityState {
  const workspace = useApprovalWorkspace()
  const { approval, matrix, matrixError, matrixLoading, delegations, delegationsError, delegationsLoading, canManageMatrix, actorId, roles, permissions } = workspace
  const loadedMatrix = canManageMatrix && matrix && !matrixError ? matrix : null
  const version = versionForApproval(loadedMatrix?.versions, approval.matrixVersionId)
  const stageKnown = Boolean(loadedMatrix && approval.matrixVersionId)
  const level = levelForStage(version?.levels, approval.stage)
  const limitsKnown = Boolean(canManageMatrix && delegations && !delegationsError)
  const limits = limitsKnown
    ? applicableLimits(delegations ?? [], actorId ?? '', approval.stage, level?.roleCode ?? null, approval.id)
    : []
  const availability = decisionActions({
    status: approval.status,
    actorId,
    requestedBy: approval.requestedBy,
    permissions,
    roles,
    stageKnown,
    stageRole: level?.roleCode ?? null,
    limitsKnown,
    limitCoversAmount: limitCoversAmount(limits, asDecimal(approval.amount)),
  })
  return {
    availability,
    version,
    level,
    limits,
    limitsKnown,
    waiting: matrixLoading || delegationsLoading,
  }
}
