import type { LoanProduct, LoanProductSummary, LoanProductVersion } from './types'

export type EditTarget =
  | { mode: 'update'; version: LoanProductVersion }
  | { mode: 'open'; version: LoanProductVersion }
  | { mode: 'locked'; reason: string }

export type ProductActions = {
  submit: boolean
  approve: boolean
  returnToDraft: boolean
  activate: boolean
  suspend: boolean
  deactivate: boolean
}

const OPEN_STATUSES = ['DRAFT', 'PENDING_APPROVAL', 'APPROVED'] as const

export function isSelectableForNewApplication(product: Pick<LoanProductSummary, 'status'>): boolean {
  return product.status === 'ACTIVE'
}

export function offeredProductSummaries(products: readonly LoanProductSummary[]): LoanProductSummary[] {
  return products.filter(isSelectableForNewApplication)
}

function findOpenVersion(versions: readonly LoanProductVersion[]): LoanProductVersion | undefined {
  for (const status of OPEN_STATUSES) {
    const match = versions.find((version) => version.status === status)
    if (match) {
      return match
    }
  }
  return undefined
}

export function resolveEditTarget(
  product: LoanProduct,
  versions: readonly LoanProductVersion[],
  actorId: string | null,
): EditTarget {
  if (product.status === 'DEACTIVATED' || product.status === 'SUPERSEDED') {
    return {
      mode: 'locked',
      reason: 'This product is closed. Published versions stay attached to the loans that were booked on them.',
    }
  }
  const open = findOpenVersion(versions)
  if (open?.status === 'APPROVED') {
    return {
      mode: 'locked',
      reason: 'An approved version can only be activated. The version already in force stays unchanged until then.',
    }
  }
  if (open?.status === 'PENDING_APPROVAL') {
    if (actorId && open.submittedBy === actorId) {
      return { mode: 'update', version: open }
    }
    return {
      mode: 'locked',
      reason: 'Only the officer who submitted this version can change it while it awaits approval.',
    }
  }
  if (open?.status === 'DRAFT') {
    return { mode: 'update', version: open }
  }
  if (!product.currentVersion) {
    return { mode: 'locked', reason: 'This product has no version to copy into a draft.' }
  }
  return { mode: 'open', version: product.currentVersion }
}

function sameOfficer(actorId: string | null, makerId: string | null | undefined): boolean {
  return Boolean(actorId && makerId && actorId === makerId)
}

function pendingVersion(product: LoanProduct, versions: readonly LoanProductVersion[]): LoanProductVersion | undefined {
  if (product.pendingVersionId) {
    return versions.find((version) => version.id === product.pendingVersionId)
  }
  return versions.find((version) => version.status === 'PENDING_APPROVAL' || version.status === 'APPROVED' || version.status === 'DRAFT')
}

export function productActions(input: {
  product: LoanProduct
  versions: readonly LoanProductVersion[]
  canManage: boolean
  canApprove: boolean
  actorId: string | null
}): ProductActions {
  const { product, versions, canManage, canApprove, actorId } = input
  const current = product.currentVersion
  const pending = pendingVersion(product, versions)
  const draft = versions.find((version) => version.status === 'DRAFT')
  const awaiting = [pending, current].find((version) => version?.status === 'PENDING_APPROVAL')
  const approved = [pending, current].find((version) => version?.status === 'APPROVED')
  const suspended = product.status === 'SUSPENDED' && current?.status === 'SUSPENDED'
  const makerIds = [current?.submittedBy, pending?.submittedBy].filter((id): id is string => Boolean(id))
  const actorIsMaker = makerIds.some((id) => sameOfficer(actorId, id))
  const closed = product.status === 'DEACTIVATED' || product.status === 'SUPERSEDED'
  const activationMaker = approved?.submittedBy ?? (suspended ? current?.submittedBy : undefined)

  return {
    submit: Boolean(canManage && draft),
    approve: Boolean(canApprove && awaiting && !sameOfficer(actorId, awaiting?.submittedBy)),
    returnToDraft: Boolean(canManage && awaiting && sameOfficer(actorId, awaiting?.submittedBy)),
    activate: Boolean(canApprove && (approved || suspended) && !sameOfficer(actorId, activationMaker)),
    suspend: Boolean(canApprove && product.status === 'ACTIVE' && current?.status === 'ACTIVE' && !sameOfficer(actorId, current.submittedBy)),
    deactivate: Boolean(canApprove && !closed && !actorIsMaker),
  }
}
