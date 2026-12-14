export type DecimalValue = string | number | null

export type CollateralType =
  | 'LAND'
  | 'RESIDENTIAL_PROPERTY'
  | 'COMMERCIAL_PROPERTY'
  | 'VEHICLE'
  | 'EQUIPMENT'
  | 'MACHINERY'
  | 'INVENTORY'
  | 'FIXED_DEPOSIT'
  | 'RECEIVABLES'
  | 'OTHER'

export type VerificationStatus = 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'RELEASED'

export type CollateralDocumentCode =
  | 'TITLE'
  | 'VALUATION_REPORT'
  | 'INSURANCE_POLICY'
  | 'LEGAL_OPINION'
  | 'SEARCH_REPORT'
  | 'PHOTOGRAPH'
  | 'OTHER'

export type ValuationKind = 'INITIAL' | 'REVALUATION'
export type ValuationDecision = 'APPROVE' | 'REJECT'
export type CollateralCheck = 'OWNERSHIP' | 'DOCUMENTS' | 'LEGAL' | 'INSURANCE' | 'ENCUMBRANCE' | 'APPROVE' | 'REJECT'
export type CheckOutcome = 'VERIFIED' | 'FAILED' | 'CLEAR' | 'ENCUMBERED' | 'NOT_REQUIRED'
export type GuarantorEmployment = 'EMPLOYED' | 'SELF_EMPLOYED' | 'UNEMPLOYED' | 'RETIRED' | 'STUDENT'
export type GuarantorDecision = 'VERIFY' | 'REJECT'
export type GuaranteeDecision = 'ACCEPT' | 'REJECT'
export type GuarantorDocumentCode = 'GUARANTEE_AGREEMENT' | 'IDENTITY' | 'INCOME_EVIDENCE' | 'CONSENT' | 'OTHER'

export type CollateralSummary = {
  id: string
  reference: string | null
  customerId: string | null
  collateralType: string | null
  description: string | null
  ownerName: string | null
  ownerIdentifier: string | null
  identificationNumber: string | null
  location: string | null
  marketValue: DecimalValue
  forcedSaleValue: DecimalValue
  eligibleLendingValue: DecimalValue
  currencyCode: string | null
  lendingRatio: DecimalValue
  valuationDate: string | null
  valuationExpiresOn: string | null
  valuationExpired: boolean | null
  valuerName: string | null
  valuerReference: string | null
  verificationStatus: string | null
  ownershipStatus: string | null
  documentStatus: string | null
  legalStatus: string | null
  insuranceStatus: string | null
  encumbranceStatus: string | null
  allocatedAmount: DecimalValue
  availableAmount: DecimalValue
  approvedBy: string | null
  createdAt: string | null
  updatedAt: string | null
}

export type Valuation = {
  id: string
  kind: string | null
  status: string | null
  marketValue: DecimalValue
  forcedSaleValue: DecimalValue
  lendingRatio: DecimalValue
  calculatedEligibleValue: DecimalValue
  acceptedEligibleValue: DecimalValue
  valuationDate: string | null
  expiryDate: string | null
  valuerName: string | null
  valuerReference: string | null
  submittedBy: string | null
  decidedBy: string | null
  decidedAt: string | null
  decisionReason: string | null
  createdAt: string | null
}

export type StoredDocument = {
  id: string
  documentCode: string | null
  fileName: string | null
  contentType: string | null
  sizeBytes: number | null
  checksumSha256: string | null
  uploadedAt: string | null
}

export type InsurancePolicy = {
  id: string
  insurerName: string | null
  policyNumber: string | null
  coverAmount: DecimalValue
  currencyCode: string | null
  startDate: string | null
  expiryDate: string | null
}

export type Encumbrance = {
  id: string
  loanCollateralId: string | null
  source: string | null
  holderName: string | null
  referenceNumber: string | null
  amount: DecimalValue
  status: string | null
  notedAt: string | null
  releasedAt: string | null
}

export type AllocationSummary = {
  id: string
  applicationId: string | null
  allocatedAmount: DecimalValue
  sharedSecurity: boolean | null
  status: string | null
  allocatedAt: string | null
  releasedAt: string | null
}

export type CollateralRelease = {
  id: string
  settlementReference: string | null
  dischargeReference: string | null
  reason: string | null
  releasedBy: string | null
  releasedAt: string | null
}

export type CollateralDetail = {
  collateral: CollateralSummary
  valuations: Valuation[] | null
  documents: StoredDocument[] | null
  insurance: InsurancePolicy | null
  encumbrances: Encumbrance[] | null
  allocations: AllocationSummary[] | null
  releases: CollateralRelease[] | null
}

export type LoanCollateral = {
  id: string
  applicationId: string | null
  collateralId: string | null
  collateralReference: string | null
  collateralType: string | null
  allocatedAmount: DecimalValue
  sharedSecurity: boolean | null
  status: string | null
  eligibleLendingValue: DecimalValue
  availableAmount: DecimalValue
  coverageRatio: DecimalValue
  collateralStatus: string | null
}

export type LoanCollateralList = {
  facilityAmount: DecimalValue
  totalAllocated: DecimalValue
  coverageRatio: DecimalValue
  items: LoanCollateral[] | null
}

export type Guarantor = {
  id: string
  reference: string | null
  fullName: string | null
  phoneNumber: string | null
  email: string | null
  addressLine: string | null
  bvnMasked: string | null
  ninMasked: string | null
  bvnVerificationReference: string | null
  ninVerificationReference: string | null
  employmentStatus: string | null
  employerName: string | null
  jobTitle: string | null
  monthlyIncome: DecimalValue
  monthlyObligations: DecimalValue
  verificationStatus: string | null
  acceptanceStatus: string | null
  approvedSecurity: boolean | null
  consentRecorded: boolean | null
  rejectionReason: string | null
  documents: StoredDocument[] | null
  createdAt: string | null
  updatedAt: string | null
}

export type LoanGuarantor = {
  id: string
  applicationId: string | null
  guarantorId: string | null
  guarantorReference: string | null
  fullName: string | null
  relationship: string | null
  approvedSecurity: boolean | null
  verificationStatus: string | null
  acceptanceStatus: string | null
  consentRecorded: boolean | null
  linkedAt: string | null
}

export type AuditRecord = {
  id: string
  correlationId: string | null
  actorUserId: string | null
  actor: string | null
  actorRole: string | null
  action: string | null
  module: string | null
  entityType: string | null
  entityId: string | null
  outcome: string | null
  ipAddress: string | null
  userAgent: string | null
  chainSeq: number | null
  previousHash: string | null
  recordHash: string | null
  occurredAt: string | null
}

export type AuditPage = {
  items: AuditRecord[]
  page: number
  size: number
  total: number
  chainIntact: boolean
}

export type CollateralListQuery = {
  customerId?: string
  type?: string
  status?: string
  q?: string
  page: number
  size: number
}

export type InsuranceBody = {
  insurerName: string
  policyNumber: string
  coverAmount: string
  startDate: string
  expiryDate: string
}

export type CreateCollateralBody = {
  customerId: string
  collateralType: CollateralType
  description: string
  ownerName: string
  ownerIdentifier: string | null
  identificationNumber: string | null
  location: string | null
  marketValue: string
  forcedSaleValue: string
  eligibleLendingValue: string | null
  valuationDate: string
  expiryDate: string | null
  valuerName: string
  valuerReference: string | null
  lendingRatio: string | null
  insurance: InsuranceBody | null
}

export type UpdateCollateralBody = {
  description: string | null
  ownerName: string | null
  ownerIdentifier: string | null
  identificationNumber: string | null
  location: string | null
  insurance: InsuranceBody | null
}

export type CreateValuationBody = {
  kind: ValuationKind
  marketValue: string
  forcedSaleValue: string
  eligibleLendingValue: string | null
  valuationDate: string
  expiryDate: string | null
  valuerName: string
  valuerReference: string | null
  lendingRatio: string | null
}

export type ValuationDecisionBody = {
  decision: ValuationDecision
  reason: string | null
}

export type VerifyCollateralBody = {
  check: CollateralCheck
  outcome: CheckOutcome | null
  notes: string | null
  encumbranceHolder: string | null
  encumbranceReference: string | null
  encumbranceAmount: string | null
}

export type ReleaseCollateralBody = {
  settlementReference: string
  dischargeReference: string
  reason: string
}

export type AllocateCollateralBody = {
  collateralId: string
  allocatedAmount: string
  sharedSecurity: boolean
}

export type CreateGuarantorBody = {
  fullName: string
  phoneNumber: string
  email: string | null
  addressLine: string
  bvn: string
  nin: string
  bvnVerificationReference: string
  ninVerificationReference: string
  employmentStatus: GuarantorEmployment
  employerName: string | null
  jobTitle: string | null
  monthlyIncome: string
  monthlyObligations: string
  consentGiven: true
  consentStatement: string
}

export type GuarantorVerificationBody = {
  decision: GuarantorDecision
  notes: string | null
}

export type GuaranteeAcceptanceBody = {
  decision: GuaranteeDecision
  notes: string | null
}

export type LinkGuarantorBody = {
  guarantorId: string
  relationship: string
}
