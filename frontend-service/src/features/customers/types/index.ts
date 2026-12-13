export type CustomerType = 'INDIVIDUAL' | 'SME'
export type CustomerStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'BLACKLISTED'
export type CustomerCategory = 'RETAIL' | 'MICRO' | 'SMALL' | 'MEDIUM' | 'CORPORATE'
export type KycStatus = 'NOT_STARTED' | 'VERIFIED' | 'FAILED' | 'REVIEW'
export type RiskClassification = 'LOW' | 'MEDIUM' | 'HIGH' | 'UNACCEPTABLE'
export type EmploymentStatus = 'EMPLOYED' | 'SELF_EMPLOYED' | 'UNEMPLOYED' | 'STUDENT' | 'RETIRED'
export type BusinessType =
  | 'SOLE_PROPRIETORSHIP'
  | 'PARTNERSHIP'
  | 'LIMITED_LIABILITY'
  | 'PUBLIC_LIMITED'
  | 'INCORPORATED_TRUSTEE'
  | 'COOPERATIVE'
export type DocumentType =
  | 'IDENTITY'
  | 'PROOF_OF_ADDRESS'
  | 'PAYSLIP'
  | 'BANK_STATEMENT'
  | 'CAC'
  | 'FINANCIAL_STATEMENT'
  | 'BOARD_RESOLUTION'
  | 'DIRECTOR_IDENTIFICATION'
  | 'COLLATERAL'
export type CheckType = 'BVN' | 'NIN' | 'CAC' | 'BANK_ACCOUNT'
export type ConsentType = 'DATA_PROCESSING' | 'IDENTITY_VERIFICATION' | 'CREDIT_BUREAU' | 'MARKETING'

export type Address = {
  id: string
  addressType: string
  line1: string
  line2: string | null
  city: string
  state: string
  countryCode: string
  postalCode: string | null
}

export type Party = {
  id: string
  fullName: string
  dateOfBirth: string | null
  phoneNumber: string | null
  email: string | null
  position: string | null
  ownershipPercentage: string | number | null
  bvnMasked: string | null
  ninMasked: string | null
}

export type IndividualProfile = {
  fullName: string
  dateOfBirth: string
  phoneNumber: string
  email: string
  bvnMasked: string
  ninMasked: string
  employmentStatus: string
  employerName: string | null
  occupation: string | null
  monthlyIncome: string | number
  monthlyExpenses: string | number
  nextOfKinName: string
  nextOfKinRelationship: string
  nextOfKinPhone: string
  nextOfKinAddress: string
}

export type SmeProfile = {
  registeredBusinessName: string
  tradingName: string | null
  cacRegistrationNumber: string
  businessType: string
  businessSector: string
  incorporationDate: string | null
  annualTurnover: string | number
  monthlyRevenue: string | number
  operatingExpenses: string | number
  taxIdentificationNumberMasked: string
}

export type Customer = {
  id: string
  customerReference: string
  customerType: CustomerType
  status: CustomerStatus
  category: CustomerCategory
  displayName: string
  email: string
  phoneNumber: string
  userId: string | null
  branchId: string | null
  kycStatus: KycStatus
  riskClassification: RiskClassification | null
  blacklisted: boolean
  blacklistReason: string | null
  complianceHold: boolean
  complianceHoldReason: string | null
  disbursementAllowed: boolean
  disbursementBlockedReasons: string[] | null
  individual: IndividualProfile | null
  sme: SmeProfile | null
  addresses: Address[] | null
  directors: Party[] | null
  beneficialOwners: Party[] | null
  authorisedRepresentatives: Party[] | null
  createdAt: string
  updatedAt: string
}

export type CustomerSummary = {
  id: string
  customerReference: string
  customerType: CustomerType
  status: CustomerStatus
  category: CustomerCategory
  displayName: string
  email: string
  phoneNumber: string
  branchId: string | null
  kycStatus: KycStatus
  riskClassification: RiskClassification | null
  blacklisted: boolean
  complianceHold: boolean
}

export type CustomerSearchQuery = {
  q?: string
  customerType?: string
  status?: string
  category?: string
  branchId?: string
  reference?: string
  email?: string
  phoneNumber?: string
  bvn?: string
  nin?: string
  cacNumber?: string
  page?: number
  size?: number
}

export type ConsentInput = {
  type: ConsentType
  granted: boolean
  version: string
}

export type AddressInput = {
  line1: string
  line2?: string
  city: string
  state: string
  countryCode: string
  postalCode?: string
}

export type CreateCustomerInput = {
  customerType: CustomerType
  category?: CustomerCategory
  branchId: string
  displayName: string
  email: string
  phoneNumber: string
  consents: ConsentInput[]
}

export type UpdateCustomerInput = {
  displayName?: string
  email?: string
  phoneNumber?: string
  category?: CustomerCategory
  branchId?: string
  status?: CustomerStatus
  blacklistReason?: string
  riskClassification?: RiskClassification
}

export type IndividualProfileInput = {
  fullName: string
  dateOfBirth: string
  phoneNumber: string
  email: string
  bvn: string
  nin: string
  residentialAddress: AddressInput
  employmentStatus: EmploymentStatus
  employerName?: string
  occupation?: string
  monthlyIncome: string
  monthlyExpenses: string
  nextOfKin: {
    fullName: string
    relationship: string
    phoneNumber: string
    address: string
  }
  consents: ConsentInput[]
}

export type RepresentativeInput = {
  fullName: string
  phoneNumber: string
  email?: string
  position: string
}

export type SmeProfileInput = {
  registeredBusinessName: string
  tradingName?: string
  cacRegistrationNumber: string
  businessType: BusinessType
  businessSector: string
  incorporationDate?: string
  businessAddress: AddressInput
  annualTurnover: string
  monthlyRevenue: string
  operatingExpenses: string
  taxIdentificationNumber: string
  authorisedRepresentatives: RepresentativeInput[]
  consents: ConsentInput[]
}

export type DirectorInput = {
  fullName: string
  dateOfBirth: string
  phoneNumber: string
  email?: string
  position?: string
  bvn: string
  nin?: string
}

export type BeneficialOwnerInput = {
  fullName: string
  dateOfBirth: string
  phoneNumber: string
  email?: string
  ownershipPercentage: string
  bvn: string
  nin?: string
}

export type AccountVerifyInput = {
  bankCode: string
  accountNumber: string
}

export type KycCheck = {
  id: string
  checkType: string
  outcome: string
  provider: string | null
  reference: string | null
  detail: string | null
  completedAt: string | null
}

export type ReviewCase = {
  id: string
  caseType: string
  status: string
  mandatoryHold: boolean
  summary: string | null
  openedAt: string | null
}

export type KycDetail = {
  customerId: string
  kycStatus: string
  complianceHold: boolean
  complianceHoldReason: string | null
  disbursementAllowed: boolean
  disbursementBlockedReasons: string[] | null
  checks: KycCheck[] | null
  reviewCases: ReviewCase[] | null
}

export type ScreeningResult = {
  id: string
  screeningType: string
  outcome: string
  provider: string | null
  detail: string | null
  screenedAt: string | null
}

export type ScreeningDetail = {
  customerId: string
  riskClassification: string | null
  riskScore: number | null
  results: ScreeningResult[] | null
}

export type CustomerDocument = {
  id: string
  documentType: string
  fileName: string
  contentType: string
  sizeBytes: number
  checksumSha256: string
  malwareScanStatus: string
  createdAt: string
}

export type BankAccount = {
  id: string
  bankCode: string
  bankName: string
  accountNumberMasked: string
  accountName: string | null
  currencyCode: string
  verificationStatus: string
  verifiedAt: string | null
}

export type AuditRecord = {
  id: string
  correlationId: string | null
  actorUserId: string | null
  actor: string | null
  actorRole: string | null
  action: string
  module: string
  entityType: string
  entityId: string | null
  outcome: string | null
  ipAddress: string | null
  userAgent: string | null
  chainSeq: number
  occurredAt: string | null
}

export type AuditPage = {
  items: AuditRecord[]
  page: number
  size: number
  total: number
  chainIntact: boolean
}
