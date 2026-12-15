import type { AcceptOfferBody, GenerateOfferBody, OfferReasonBody } from './types'

export function acceptanceBody(input: {
  version: number
  identityVerificationReference: string
  agreementRead: boolean
  checksum: string
}): AcceptOfferBody {
  return {
    version: input.version,
    identityVerificationReference: input.identityVerificationReference.trim(),
    agreementRead: input.agreementRead,
    expectedChecksum: input.checksum.trim(),
  }
}

export function reasonBody(version: number, reason: string): OfferReasonBody {
  return {
    version,
    reason: reason.trim(),
  }
}

export function generateBody(input: {
  principal: string
  disbursementDate: string
  expiresOn: string
  issue: boolean
}): GenerateOfferBody {
  const body: GenerateOfferBody = { issue: input.issue }
  const principal = input.principal.trim()
  const disbursementDate = input.disbursementDate.trim()
  const expiresOn = input.expiresOn.trim()
  if (principal.length > 0) {
    body.principal = principal
  }
  if (disbursementDate.length > 0) {
    body.disbursementDate = disbursementDate
  }
  if (expiresOn.length > 0) {
    body.expiresOn = expiresOn
  }
  return body
}
