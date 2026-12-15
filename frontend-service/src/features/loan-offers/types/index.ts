export type DecimalValue = string | number | null

export type OfferPortal = 'STAFF' | 'CUSTOMER'

export type OfferStatus = 'DRAFT' | 'ISSUED' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'CANCELLED'

export type OfferFee = {
  type: string | null
  name: string | null
  calculation: string | null
  amount: DecimalValue
  rate: DecimalValue
  charged: DecimalValue
}

export type OfferTerms = {
  productId: string | null
  productCode: string | null
  productName: string | null
  productVersionId: string | null
  principal: DecimalValue
  currencyCode: string | null
  interestRate: DecimalValue
  interestMethod: string | null
  interestPeriod: string | null
  tenure: number | null
  tenureUnit: string | null
  repaymentFrequency: string | null
  dayCountConvention: string | null
  roundingPrecision: number | null
  roundingMethod: string | null
  gracePeriodDays: number | null
  instalmentAmount: DecimalValue
  processingFees: DecimalValue
  otherFees: DecimalValue
  taxes: DecimalValue
  taxRate: DecimalValue
  totalInterest: DecimalValue
  totalRepayment: DecimalValue
  netDisbursement: DecimalValue
  disbursementDate: string | null
  fees: OfferFee[] | null
  disbursementConditions: string | null
  collateralDetails: string | null
  guarantorDetails: string | null
  defaultProvisions: string | null
}

export type LoanOffer = {
  id: string
  reference: string | null
  applicationId: string | null
  applicationReference: string | null
  customerId: string | null
  customerName: string | null
  customerReference: string | null
  status: string | null
  expiresAt: string | null
  acceptedAt: string | null
  version: number | null
  offerVersion: number | null
  engineVersion: string | null
  calculationFingerprint: string | null
  terms: OfferTerms | null
  agreementId: string | null
  agreementChecksum: string | null
  signatureDisclaimer: string | null
}

export type LoanOfferSummary = {
  id: string
  reference: string | null
  applicationId: string | null
  applicationReference: string | null
  productName: string | null
  status: string | null
  principal: DecimalValue
  currencyCode: string | null
  instalmentAmount: DecimalValue
  expiresAt: string | null
  version: number | null
}

export type ScheduleItem = {
  instalmentNumber: number | null
  dueDate: string | null
  openingBalance: DecimalValue
  principalDue: DecimalValue
  interestDue: DecimalValue
  instalmentAmount: DecimalValue
  closingBalance: DecimalValue
}

export type AgreementAcceptance = {
  id: string | null
  acceptedAt: string | null
  identityVerificationReference: string | null
  kycStatus: string | null
  signatureProvider: string | null
  signatureAssurance: string | null
  signatureReference: string | null
  disclaimer: string | null
}

export type RelatedAgreement = {
  id: string | null
  kind: string | null
  checksumSha256: string | null
  superseded: boolean | null
}

export type Agreement = {
  id: string | null
  offerId: string | null
  offerVersion: number | null
  kind: string | null
  templateId: string | null
  templateVersion: number | null
  checksumSha256: string | null
  sizeBytes: number | null
  contentType: string | null
  fileName: string | null
  frozenAt: string | null
  supersededAt: string | null
  renderedText: string | null
  integrity: string | null
  acceptance: AgreementAcceptance | null
  related: RelatedAgreement[] | null
  signatureDisclaimer: string | null
}

export type AcceptOfferBody = {
  version: number
  identityVerificationReference: string
  agreementRead: boolean
  expectedChecksum?: string
}

export type OfferReasonBody = {
  version: number
  reason: string
}

export type GenerateOfferBody = {
  principal?: string
  disbursementDate?: string
  expiresOn?: string
  issue?: boolean
}

export type OfferCustomer = {
  id: string
  displayName: string | null
  kycStatus: string | null
  blacklisted: boolean | null
  complianceHold: boolean | null
}

export type IdentityCheck = {
  outcome: string | null
  reference: string | null
  completedAt: string | null
}

export type OfferKyc = {
  kycStatus: string | null
  checks: IdentityCheck[] | null
}

export type OfferAuditRecord = {
  id: string
  actor: string | null
  actorRole: string | null
  action: string | null
  entityId: string | null
  outcome: string | null
  occurredAt: string | null
}

export type OfferAuditPage = {
  items: OfferAuditRecord[]
  page: number
  size: number
  total: number
  chainIntact: boolean
}

export type AgreementQuery = {
  version?: number
  kind?: string
}

export type DownloadedAgreement = {
  blob: Blob
  fileName: string
  headerChecksum: string | null
}
