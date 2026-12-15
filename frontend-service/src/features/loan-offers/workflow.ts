import { ApiRequestError } from '../../services/apiError'
import type { Agreement, AgreementAcceptance, IdentityCheck, LoanOffer, LoanOfferSummary, OfferCustomer, ScheduleItem } from './types'

const OPEN_FOR_CANCEL = new Set(['DRAFT', 'ISSUED'])
const POSITIVE_CHECKS = new Set(['VERIFIED', 'CLEAR', 'PASSED'])

export type AcceptGate = {
  allowed: boolean
  reason: string | null
}

export type SignatureStepState = 'complete' | 'current' | 'waiting' | 'blocked'

export type SignatureStep = {
  id: string
  label: string
  state: SignatureStepState
  detail: string
}

type ExpirySource = {
  status: string | null
  expiresAt: string | null
}

export function isConcurrentConflict(error: unknown): boolean {
  return error instanceof ApiRequestError && error.status === 409
}

export function expiryTime(value: string | null | undefined): number | null {
  if (!value) {
    return null
  }
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? null : time
}

/** An issued or draft offer is expired when its stored expiry is not still in the future, or when the service already marked it expired. */
export function isExpired(offer: ExpirySource, now: Date): boolean {
  if (offer.status === 'EXPIRED') {
    return true
  }
  if (offer.status !== 'ISSUED' && offer.status !== 'DRAFT') {
    return false
  }
  const expiry = expiryTime(offer.expiresAt)
  if (expiry == null) {
    return false
  }
  return expiry <= now.getTime()
}

export function canAccept(offer: ExpirySource & { version: number | null }, now: Date): AcceptGate {
  if (offer.status === 'ACCEPTED') {
    return { allowed: false, reason: 'This offer is already accepted.' }
  }
  if (offer.status === 'DECLINED') {
    return { allowed: false, reason: 'This offer was declined.' }
  }
  if (offer.status === 'CANCELLED') {
    return { allowed: false, reason: 'This offer was cancelled.' }
  }
  if (offer.status === 'DRAFT') {
    return { allowed: false, reason: 'This offer has not been issued.' }
  }
  if (isExpired(offer, now)) {
    return { allowed: false, reason: 'This offer has expired and cannot be accepted.' }
  }
  if (offer.status !== 'ISSUED') {
    return { allowed: false, reason: 'Only an issued offer can be accepted.' }
  }
  if (!offer.expiresAt) {
    return { allowed: false, reason: 'This offer has no expiry from the offer service.' }
  }
  if (offer.version == null || !Number.isInteger(offer.version)) {
    return { allowed: false, reason: 'The offer version is missing.' }
  }
  return { allowed: true, reason: null }
}

export function canDecline(offer: ExpirySource & { version: number | null }, now: Date): AcceptGate {
  if (offer.status !== 'ISSUED') {
    return { allowed: false, reason: 'Only an issued offer can be declined.' }
  }
  if (isExpired(offer, now)) {
    return { allowed: false, reason: 'This offer has expired and cannot be declined.' }
  }
  if (offer.version == null || !Number.isInteger(offer.version)) {
    return { allowed: false, reason: 'The offer version is missing.' }
  }
  return { allowed: true, reason: null }
}

export function canCancel(offer: ExpirySource & { version: number | null }, now: Date): AcceptGate {
  if (!offer.status || !OPEN_FOR_CANCEL.has(offer.status)) {
    return { allowed: false, reason: 'Only a draft or issued offer can be cancelled.' }
  }
  if (isExpired(offer, now)) {
    return { allowed: false, reason: 'This offer has expired and cannot be cancelled.' }
  }
  if (offer.version == null || !Number.isInteger(offer.version)) {
    return { allowed: false, reason: 'The offer version is missing.' }
  }
  return { allowed: true, reason: null }
}

export function customerAcceptBlock(profile: OfferCustomer | null): string | null {
  if (!profile) {
    return 'Your customer profile could not be loaded, so acceptance cannot be recorded.'
  }
  if (profile.kycStatus !== 'VERIFIED') {
    return 'Your identity is not verified, so this offer cannot be accepted.'
  }
  if (profile.blacklisted !== false) {
    return 'A blacklist is in force, so this offer cannot be accepted.'
  }
  if (profile.complianceHold !== false) {
    return 'A compliance hold is in force, so this offer cannot be accepted.'
  }
  return null
}

export function agreementAcceptBlock(checksum: string | null | undefined): string | null {
  if (!checksum || checksum.trim().length === 0) {
    return 'The loan agreement is not available from the offer service.'
  }
  return null
}

export function identityReference(checks: readonly IdentityCheck[] | null | undefined): string | null {
  const positive = (checks ?? []).filter(
    (check) => check.outcome != null && POSITIVE_CHECKS.has(check.outcome) && check.reference != null && check.reference.trim().length > 0,
  )
  if (positive.length === 0) {
    return null
  }
  const sorted = [...positive].sort((left, right) => (right.completedAt ?? '').localeCompare(left.completedAt ?? ''))
  return sorted[0]?.reference?.trim() ?? null
}

export function acceptanceRecorded(offer: Pick<LoanOffer, 'status' | 'acceptedAt'>): boolean {
  return offer.status === 'ACCEPTED' && Boolean(offer.acceptedAt)
}

export function signatureRecorded(acceptance: AgreementAcceptance | null | undefined): boolean {
  if (!acceptance) {
    return false
  }
  return Boolean(acceptance.signatureProvider && acceptance.signatureAssurance && acceptance.signatureReference)
}

export function checksumsMatch(left: string | null | undefined, right: string | null | undefined): boolean {
  if (!left || !right) {
    return false
  }
  return left.trim().toLowerCase() === right.trim().toLowerCase()
}

/** A download is kept only when the header or file digest matches the agreement checksum returned by the service. */
export function downloadIsAuthentic(expected: string | null | undefined, headerChecksum: string | null, digest: string | null): boolean {
  if (!expected || expected.trim().length === 0) {
    return false
  }
  if (!headerChecksum && !digest) {
    return false
  }
  if (headerChecksum && !checksumsMatch(headerChecksum, expected)) {
    return false
  }
  if (digest && !checksumsMatch(digest, expected)) {
    return false
  }
  return true
}

export function scheduleBounds(items: readonly ScheduleItem[]): { first: string | null; last: string | null } {
  const ordered = items
    .filter((item) => item.dueDate && item.dueDate.trim().length > 0)
    .slice()
    .sort((left, right) => (left.instalmentNumber ?? 0) - (right.instalmentNumber ?? 0))
  if (ordered.length === 0) {
    return { first: null, last: null }
  }
  return {
    first: ordered[0]?.dueDate ?? null,
    last: ordered[ordered.length - 1]?.dueDate ?? null,
  }
}

export function countByStatus(items: readonly LoanOfferSummary[]): Record<string, number> {
  const counts: Record<string, number> = {
    DRAFT: 0,
    ISSUED: 0,
    ACCEPTED: 0,
    DECLINED: 0,
    EXPIRED: 0,
    CANCELLED: 0,
  }
  for (const item of items) {
    if (item.status && item.status in counts) {
      counts[item.status] += 1
    }
  }
  return counts
}

export function signatureProgress(offer: LoanOffer, agreement: Agreement | null, now: Date): SignatureStep[] {
  const accepted = acceptanceRecorded(offer)
  const evidence = signatureRecorded(agreement?.acceptance)
  const agreementReady = Boolean(agreement?.checksumSha256)
  const expired = isExpired(offer, now)
  const issued = offer.status === 'ISSUED' || accepted

  const acceptanceDetail = accepted
    ? 'The offer service stored this acceptance.'
    : expired
      ? 'This offer has expired, so acceptance was not recorded.'
      : 'Acceptance is recorded only after the offer service accepts the request.'

  const evidenceDetail = evidence
    ? `${agreement?.acceptance?.signatureProvider ?? ''} · ${agreement?.acceptance?.signatureAssurance ?? ''}`
    : accepted
      ? 'Acceptance is stored. Provider evidence has not been returned on the agreement.'
      : 'Provider evidence is read from the agreement after acceptance.'

  return [
    {
      id: 'issued',
      label: 'Offer issued',
      state: issued ? 'complete' : offer.status === 'DRAFT' ? 'current' : 'waiting',
      detail: issued ? 'The offer has been issued.' : 'The offer is not issued.',
    },
    {
      id: 'agreement',
      label: 'Agreement frozen',
      state: agreementReady ? 'complete' : issued ? 'current' : 'waiting',
      detail: agreementReady ? 'The agreement checksum is available.' : 'The agreement checksum has not been returned.',
    },
    {
      id: 'acceptance',
      label: 'Acceptance recorded',
      state: accepted ? 'complete' : expired ? 'blocked' : issued ? 'current' : 'waiting',
      detail: acceptanceDetail,
    },
    {
      id: 'evidence',
      label: 'Signature evidence',
      state: evidence ? 'complete' : accepted ? 'current' : 'waiting',
      detail: evidenceDetail,
    },
  ]
}
