import { describe, expect, it } from 'vitest'
import { ApiRequestError } from '../../services/apiError'
import { matrixSchema, decisionSchema } from './schemas'
import {
  applicableLimits,
  commentRequired,
  decisionActions,
  isConcurrentConflict,
  limitCoversAmount,
  requiredLevels,
} from './workflow'
import type { Delegation } from './types'

const actor = '6f1c0a3e-1c2b-4d5e-8f90-123456789abc'
const other = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

function level(stage: string, sequence: number, maxAmount: string | null) {
  return { stage, sequence, minAmount: '0.00', maxAmount, roleCode: stage }
}

describe('approval workflow', () => {
  it('stops required stages at the level that covers the amount', () => {
    const levels = [
      level('LOAN_OFFICER', 1, '100000.00'),
      level('CREDIT_MANAGER', 2, null),
      level('CREDIT_COMMITTEE', 3, null),
    ]
    expect(requiredLevels(levels, '50000.00')?.map((item) => item.stage)).toEqual(['LOAN_OFFICER'])
    expect(requiredLevels(levels, '250000.00')?.map((item) => item.stage)).toEqual(['LOAN_OFFICER', 'CREDIT_MANAGER'])
    expect(requiredLevels([level('LOAN_OFFICER', 1, '1000.00')], '5000.00')).toEqual([])
  })

  it('requires a comment on every decision', () => {
    expect(commentRequired()).toBe(true)
    expect(decisionSchema.safeParse({ action: 'approve', reason: '   ', delegateUserId: '' }).success).toBe(false)
    expect(decisionSchema.safeParse({ action: 'reject', reason: 'Income evidence is incomplete.', delegateUserId: '' }).success).toBe(true)
  })

  it('hides decisions from the requester and from roles outside the stage', () => {
    const open = {
      status: 'PENDING',
      actorId: actor,
      requestedBy: other,
      permissions: ['LOAN_APPROVE'],
      roles: ['LOAN_OFFICER'],
      stageKnown: false,
      stageRole: null,
      limitsKnown: false,
      limitCoversAmount: false,
    }
    expect(decisionActions({ ...open, requestedBy: actor }).actions).toEqual([])
    expect(decisionActions({ ...open, requestedBy: actor }).blockedReason).toMatch(/cannot decide/)
    expect(decisionActions({ ...open, stageKnown: true, stageRole: 'CREDIT_MANAGER' }).actions).toEqual([])
    expect(decisionActions({ ...open, status: 'APPROVED' }).blockedReason).toMatch(/closed/)
    expect(decisionActions(open).actions).toEqual(['approve', 'return', 'request-information', 'delegate'])
    expect(decisionActions({ ...open, permissions: ['LOAN_REJECT'] }).actions).toEqual(['reject', 'return', 'request-information'])
    expect(decisionActions({ ...open, permissions: ['APPROVAL_VIEW'] }).actions).toEqual([])
  })

  it('hides decisions above the delegated limit when the limit is known', () => {
    const limits = [
      delegation('100000.00', 'CREDIT_MANAGER'),
    ]
    const matching = applicableLimits(limits, actor, 'CREDIT_MANAGER', 'CREDIT_MANAGER', 'approval-1')
    expect(limitCoversAmount(matching, '100000.00')).toBe(true)
    expect(limitCoversAmount(matching, '100000.01')).toBe(false)
    expect(
      decisionActions({
        status: 'INFORMATION_REQUESTED',
        actorId: actor,
        requestedBy: other,
        permissions: ['LOAN_APPROVE', 'LOAN_REJECT'],
        roles: ['CREDIT_MANAGER'],
        stageKnown: true,
        stageRole: 'CREDIT_MANAGER',
        limitsKnown: true,
        limitCoversAmount: false,
      }).blockedReason,
    ).toMatch(/delegated limit/)
  })

  it('treats a conflicting decision as a reload, not a new submission', () => {
    expect(isConcurrentConflict(new ApiRequestError('This approval was updated by another decision', 409, 'CONFLICT', []))).toBe(true)
    expect(isConcurrentConflict(new ApiRequestError('Forbidden', 403, 'FORBIDDEN', []))).toBe(false)
  })

  it('rejects a matrix whose levels leave the top of the band uncovered', () => {
    const result = matrixSchema.safeParse({
      code: 'BRANCH',
      name: 'Branch matrix',
      description: '',
      productId: '',
      customerSegment: '',
      branchId: '',
      riskRating: '',
      collateralStatus: '',
      securityClassification: '',
      exceptionType: '',
      automatedAllowed: false,
      amountMin: '0',
      amountMax: '500000',
      levels: [
        {
          stage: 'LOAN_OFFICER',
          sequence: '1',
          roleCode: 'LOAN_OFFICER',
          minAmount: '0',
          maxAmount: '100000',
          quorum: '1',
          expiryHours: '24',
          manualRequired: true,
          automated: false,
          escalateOnExpiry: true,
        },
      ],
    })
    expect(result.success).toBe(false)
  })
})

function delegation(maxAmount: string, stage: string): Delegation {
  return {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    userId: actor,
    approvalId: null,
    roleCode: stage,
    stage,
    branchId: null,
    maxAmount,
    currencyCode: 'NGN',
    validFrom: '2026-12-01T00:00:00Z',
    validUntil: null,
    active: true,
    reason: 'Limit',
    grantedBy: other,
    createdAt: '2026-12-01T00:00:00Z',
  }
}
