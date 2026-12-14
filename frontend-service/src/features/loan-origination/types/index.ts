export type DecimalField = string | null

export type ApplicationPortal = 'STAFF' | 'CUSTOMER'

export type IndividualFinancials = {
  monthlyIncome: DecimalField
  otherIncome: DecimalField
  monthlyExpenses: DecimalField
  employmentStatus: string | null
  employerName: string | null
  jobTitle: string | null
  employmentStartDate: string | null
}

export type SmeFinancials = {
  annualTurnover: DecimalField
  monthlyTurnover: DecimalField
  operatingExpenses: DecimalField
  monthlyCashFlow: DecimalField
  businessLiabilities: DecimalField
  authorisedToBorrow: boolean | null
  authorisedBorrowerName: string | null
  authorisedBorrowingLimit: DecimalField
}

export type ObligationItem = {
  lender: string | null
  outstandingBalance: DecimalField
  monthlyRepayment: DecimalField
}

export type GuarantorItem = {
  id: string | null
  fullName: string | null
  phoneNumber: string | null
  email: string | null
  relationship: string | null
  occupation: string | null
  addressLine: string | null
}

export type CollateralItem = {
  id: string | null
  collateralType: string | null
  description: string | null
  estimatedValue: DecimalField
  ownerName: string | null
  location: string | null
}

export type DocumentRequirement = {
  documentCode: string | null
  documentName: string | null
  required: boolean | null
  uploaded: boolean | null
  documentId: string | null
}

export type LoanApplication = {
  id: string | null
  reference: string | null
  customerId: string | null
  customerSegment: string | null
  productId: string | null
  productCode: string | null
  productName: string | null
  productVersionId: string | null
  productVersionNumber: number | null
  status: string | null
  revisionNumber: number | null
  correctionOpen: boolean | null
  amount: DecimalField
  currencyCode: string | null
  purpose: string | null
  tenure: number | null
  tenureUnit: string | null
  repaymentFrequency: string | null
  disbursementAccountId: string | null
  disbursementAccountMasked: string | null
  individualFinancials: IndividualFinancials | null
  smeFinancials: SmeFinancials | null
  obligations: ObligationItem[] | null
  guarantors: GuarantorItem[] | null
  collaterals: CollateralItem[] | null
  documents: DocumentRequirement[] | null
  channel: string | null
  submittedAt: string | null
  withdrawnAt: string | null
  decisionReason: string | null
  createdAt: string | null
  updatedAt: string | null
}

export type LoanApplicationSummary = {
  id: string | null
  reference: string | null
  customerId: string | null
  customerName: string | null
  customerSegment: string | null
  productId: string | null
  productCode: string | null
  productName: string | null
  status: string | null
  amount: DecimalField
  currencyCode: string | null
  tenure: number | null
  tenureUnit: string | null
  repaymentFrequency: string | null
  revisionNumber: number | null
  correctionOpen: boolean | null
  channel: string | null
  submittedAt: string | null
  updatedAt: string | null
}

export type ApplicationDashboard = {
  total: number | null
  drafts: number | null
  inProgress: number | null
  offers: number | null
  approved: number | null
  disbursed: number | null
  closed: number | null
  requestedAmount: DecimalField
}

export type StatusChange = {
  id: string | null
  fromStatus: string | null
  toStatus: string | null
  reason: string | null
  actorId: string | null
  occurredAt: string | null
}

export type ApplicationEvent = {
  id: string | null
  eventType: string | null
  payload: unknown
  actorId: string | null
  occurredAt: string | null
}

export type ApplicationHistory = {
  statuses: StatusChange[] | null
  events: ApplicationEvent[] | null
}

export type ApplicationDocument = {
  id: string | null
  applicationId: string | null
  documentCode: string | null
  documentName: string | null
  fileName: string | null
  contentType: string | null
  sizeBytes: number | null
  checksumSha256: string | null
  uploadedAt: string | null
}

export type IndividualFinancialsRequest = {
  monthlyIncome: string | null
  otherIncome: string | null
  monthlyExpenses: string | null
  employmentStatus: string | null
  employerName: string | null
  jobTitle: string | null
  employmentStartDate: string | null
}

export type SmeFinancialsRequest = {
  annualTurnover: string | null
  monthlyTurnover: string | null
  operatingExpenses: string | null
  monthlyCashFlow: string | null
  businessLiabilities: string | null
  authorisedToBorrow: boolean | null
  authorisedBorrowerName: string | null
  authorisedBorrowingLimit: string | null
}

export type ObligationRequest = {
  lender: string
  outstandingBalance: string
  monthlyRepayment: string
}

export type GuarantorRequest = {
  fullName: string
  phoneNumber: string
  email: string | null
  relationship: string
  occupation: string | null
  addressLine: string | null
}

export type CollateralRequest = {
  collateralType: string
  description: string | null
  estimatedValue: string
  ownerName: string
  location: string | null
}

export type SaveLoanApplicationRequest = {
  customerId?: string
  productId?: string
  amount?: string
  purpose?: string
  tenure?: number
  repaymentFrequency?: string
  disbursementAccountId?: string
  individualFinancials?: IndividualFinancialsRequest
  smeFinancials?: SmeFinancialsRequest
  obligations?: ObligationRequest[]
  guarantors?: GuarantorRequest[]
  collaterals?: CollateralRequest[]
}

export type ApplicationListQuery = {
  customerId?: string
  productId?: string
  branchId?: string
  status?: string
  customerSegment?: string
  q?: string
  sort?: string
  direction?: string
  page?: number
  size?: number
}

export type Applicant = {
  id: string
  displayName: string
  customerType: string
  status: string
  kycStatus: string
  blacklisted: boolean
  complianceHold: boolean
  customerReference: string | null
  email: string | null
}

export type ObligationForm = {
  lender: string
  outstandingBalance: string
  monthlyRepayment: string
}

export type GuarantorForm = {
  fullName: string
  phoneNumber: string
  email: string
  relationship: string
  occupation: string
  addressLine: string
}

export type CollateralForm = {
  collateralType: string
  description: string
  estimatedValue: string
  ownerName: string
  location: string
}

export type ApplicationFormValues = {
  amount: string
  tenure: string
  purpose: string
  repaymentFrequency: string
  disbursementAccountId: string
  monthlyIncome: string
  otherIncome: string
  monthlyExpenses: string
  employmentStatus: string
  employerName: string
  jobTitle: string
  employmentStartDate: string
  annualTurnover: string
  monthlyTurnover: string
  operatingExpenses: string
  monthlyCashFlow: string
  businessLiabilities: string
  authorisedToBorrow: boolean
  authorisedBorrowerName: string
  authorisedBorrowingLimit: string
  obligations: ObligationForm[]
  guarantors: GuarantorForm[]
  collaterals: CollateralForm[]
}

export type CollateralConstraint = {
  collateralType: string
  mandatory: boolean
  minimumCoveragePercent: string | null
  description: string | null
}

export type ApplicationConstraints = {
  segment: 'INDIVIDUAL' | 'SME' | null
  currencyCode: string
  minimumAmount: string | null
  maximumAmount: string | null
  minimumTenure: number | null
  maximumTenure: number | null
  tenureUnit: string | null
  repaymentFrequency: string | null
  guarantorRequired: boolean
  minimumGuarantors: number
  collateralRules: CollateralConstraint[]
  secured: boolean
}
