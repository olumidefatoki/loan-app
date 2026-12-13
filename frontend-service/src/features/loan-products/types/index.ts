export type DecimalField = string | null

export type ProductFee = {
  id?: string | null
  feeType?: string | null
  name?: string | null
  calculation?: string | null
  amount?: DecimalField
  rate?: DecimalField
}

export type ProductDocument = {
  id?: string | null
  documentCode?: string | null
  documentName?: string | null
  required?: boolean | null
}

export type EligibilityRule = {
  id?: string | null
  ruleCode?: string | null
  description?: string | null
}

export type CollateralRule = {
  id?: string | null
  collateralType?: string | null
  description?: string | null
  mandatory?: boolean | null
  minimumCoveragePercent?: DecimalField
}

export type ApprovalRule = {
  id?: string | null
  stepOrder?: number | null
  roleCode?: string | null
  description?: string | null
}

export type LoanProductVersion = {
  id?: string | null
  versionNumber?: number | null
  status?: string | null
  productName?: string | null
  description?: string | null
  customerSegment?: string | null
  currencyCode?: string | null
  minimumAmount?: DecimalField
  maximumAmount?: DecimalField
  minimumTenure?: number | null
  maximumTenure?: number | null
  tenureUnit?: string | null
  interestRate?: DecimalField
  interestMethod?: string | null
  interestPeriod?: string | null
  repaymentFrequency?: string | null
  dayCountConvention?: string | null
  roundingPrecision?: number | null
  roundingMethod?: string | null
  gracePeriodDays?: number | null
  earlyRepaymentRule?: string | null
  earlyRepaymentFeeRate?: DecimalField
  guarantorRequired?: boolean | null
  minimumGuarantors?: number | null
  guarantorNotes?: string | null
  creditBureauRequired?: boolean | null
  minimumBureauScore?: number | null
  penaltyBasis?: string | null
  penaltyRate?: DecimalField
  penaltyAmount?: DecimalField
  penaltyGraceDays?: number | null
  changeReason?: string | null
  effectiveFrom?: string | null
  effectiveTo?: string | null
  submittedBy?: string | null
  submittedAt?: string | null
  approvedBy?: string | null
  approvedAt?: string | null
  activatedBy?: string | null
  activatedAt?: string | null
  fees?: ProductFee[] | null
  documents?: ProductDocument[] | null
  eligibilityRules?: EligibilityRule[] | null
  collateralRules?: CollateralRule[] | null
  approvalRules?: ApprovalRule[] | null
}

export type LoanProduct = {
  id?: string | null
  productCode?: string | null
  category?: string | null
  status?: string | null
  currentVersion?: LoanProductVersion | null
  pendingVersionId?: string | null
  pendingVersionStatus?: string | null
  createdAt?: string | null
  updatedAt?: string | null
}

export type LoanProductSummary = {
  id?: string | null
  productCode?: string | null
  productName?: string | null
  category?: string | null
  status?: string | null
  customerSegment?: string | null
  currencyCode?: string | null
  minimumAmount?: DecimalField
  maximumAmount?: DecimalField
  minimumTenure?: number | null
  maximumTenure?: number | null
  tenureUnit?: string | null
  interestRate?: DecimalField
  interestMethod?: string | null
  repaymentFrequency?: string | null
  versionNumber?: number | null
}

export type ProductListQuery = {
  status?: string
  category?: string
  customerSegment?: string
  page?: number
  size?: number
}

export type FeeRequest = {
  feeType: string
  name: string
  calculation: string
  amount: string | null
  rate: string | null
}

export type DocumentRequest = {
  documentCode: string
  documentName: string
  required: boolean
}

export type EligibilityRequest = {
  ruleCode: string
  description: string
}

export type CollateralRequest = {
  collateralType: string
  description: string | null
  mandatory: boolean
  minimumCoveragePercent: string | null
}

export type ApprovalRequest = {
  stepOrder: number
  roleCode: string
  description: string | null
}

export type CommercialTermsRequest = {
  productName: string
  description: string | null
  customerSegment: string
  minimumAmount: string
  maximumAmount: string
  minimumTenure: number
  maximumTenure: number
  tenureUnit: string
  interestRate: string
  interestMethod: string
  interestPeriod: string
  repaymentFrequency: string
  dayCountConvention: string
  roundingPrecision: number
  roundingMethod: string
  gracePeriodDays: number
  earlyRepaymentRule: string
  earlyRepaymentFeeRate: string | null
  guarantorRequired: boolean
  minimumGuarantors: number
  guarantorNotes: string | null
  creditBureauRequired: boolean
  minimumBureauScore: number | null
  penaltyBasis: string
  penaltyRate: string | null
  penaltyAmount: string | null
  penaltyGraceDays: number
  fees: FeeRequest[]
  documents: DocumentRequest[]
  eligibilityRules: EligibilityRequest[]
  collateralRules: CollateralRequest[]
  approvalRules: ApprovalRequest[]
}

export type CreateLoanProductRequest = {
  productCode: string
  category: string
  terms: CommercialTermsRequest
}

export type CreateLoanProductVersionRequest = {
  changeReason: string | null
  terms: CommercialTermsRequest
}

export type ProductActionRequest = {
  reason?: string
  effectiveFrom?: string
}
