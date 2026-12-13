export type DecimalValue = number | string | null

export type AnalystRecommendation = 'APPROVE' | 'REJECT' | 'REFER' | 'REQUEST_INFORMATION'

export type CalculationLine = {
  formula: string | null
  expression: string | null
  inputs: Record<string, DecimalValue> | null
  output: DecimalValue
  unavailableReason: string | null
}

export type CalculationSet = {
  dti: CalculationLine | null
  dscr: CalculationLine | null
  collateralCoverage: CalculationLine | null
  disposableIncome: CalculationLine | null
}

export type AssessmentFacts = {
  segment: string | null
  monthlyGrossIncome: DecimalValue
  netIncome: DecimalValue
  monthlyExpenses: DecimalValue
  existingLoanObligations: DecimalValue
  proposedMonthlyInstalment: DecimalValue
  bankAccountTurnover: DecimalValue
  employmentMonths: number | null
  employmentStatus: string | null
  repaymentHistory: string | null
  monthlyRevenue: DecimalValue
  operatingExpenses: DecimalValue
  netOperatingCashFlow: DecimalValue
  existingLiabilities: DecimalValue
  existingDebtService: DecimalValue
  businessAgeMonths: number | null
  accountTurnover: DecimalValue
  businessSector: string | null
  financialStatementsAvailable: boolean | null
  financialStatementsAudited: boolean | null
  eligibleCollateralValue: DecimalValue
  totalSecuredExposure: DecimalValue
}

export type DecisionReason = {
  code: string | null
  severity: string | null
  message: string | null
  blocksApproval: boolean | null
}

export type CreditAssessment = {
  id: string | null
  reference: string | null
  applicationId: string | null
  customerId: string | null
  productId: string | null
  productVersionId: string | null
  segment: string | null
  status: string | null
  decision: string | null
  score: DecimalValue
  riskCategory: string | null
  scoringModelId: string | null
  scoringModelVersionId: string | null
  policyVersion: string | null
  inputs: AssessmentFacts | null
  calculations: CalculationSet | null
  reasons: DecisionReason[] | null
  analystRecommendation: string | null
  analystJustification: string | null
  assignedTo: string | null
  revision: number | null
  createdAt: string | null
  updatedAt: string | null
}

export type CreditQueueItem = {
  id: string | null
  reference: string | null
  applicationId: string | null
  customerId: string | null
  customerName: string | null
  segment: string | null
  status: string | null
  decision: string | null
  score: DecimalValue
  riskCategory: string | null
  assignedTo: string | null
  updatedAt: string | null
}

export type ScoreComponentResult = {
  code: string | null
  metric: string | null
  rawValue: DecimalValue
  rawScore: DecimalValue
  weight: DecimalValue
  weightedScore: DecimalValue
  explanation: string | null
}

export type CreditResultSummary = {
  id: string | null
  modelId: string | null
  modelVersionId: string | null
  policyVersion: string | null
  score: DecimalValue
  riskCategory: string | null
  decision: string | null
  explanation: string | null
  evaluatedAt: string | null
}

export type BureauCheck = {
  id: string | null
  providerCode: string | null
  status: string | null
  identificationMatched: boolean | null
  bureauScore: number | null
  existingExposure: DecimalValue
  failureReason: string | null
  requestedAt: string | null
  completedAt: string | null
}

export type AssessmentComment = {
  id: string | null
  authorId: string | null
  comment: string | null
  createdAt: string | null
}

export type PolicyException = {
  id: string | null
  ruleCode: string | null
  status: string | null
  justification: string | null
  requestedBy: string | null
  requestedAt: string | null
  decidedBy: string | null
  decidedAt: string | null
  decisionNote: string | null
}

export type CreditReport = {
  assessment: CreditAssessment | null
  components: ScoreComponentResult[] | null
  results: CreditResultSummary[] | null
  bureauChecks: BureauCheck[] | null
  comments: AssessmentComment[] | null
  exceptions: PolicyException[] | null
}

export type ApplicationCounts = {
  total: number | null
  pending: number | null
  awaitingApproval: number | null
  approved: number | null
  rejected: number | null
  disbursed: number | null
  withdrawn: number | null
  cancelled: number | null
  expired: number | null
}

export type RiskDistributionRow = {
  code: string | null
  name: string | null
  loanCount: number | null
  outstandingPrincipal: DecimalValue
  applications: number | null
  pendingApplications: number | null
}

export type CreditDashboard = {
  periodBounded: boolean | null
  periodStart: string | null
  periodEnd: string | null
  applications: ApplicationCounts | null
  approvedDecisions: number | null
  rejectedDecisions: number | null
  approvalRate: DecimalValue
  approvalRateDefined: boolean | null
  rejectionRate: DecimalValue
  rejectionRateDefined: boolean | null
  turnaroundDays: DecimalValue
  turnaroundSample: number | null
  averageLoanSize: DecimalValue
  riskDistribution: RiskDistributionRow[] | null
  approvalRule: string | null
  turnaroundRule: string | null
}

export type IndividualFinancials = {
  monthlyIncome: DecimalValue
  otherIncome: DecimalValue
  monthlyExpenses: DecimalValue
  employmentStatus: string | null
  employerName: string | null
  jobTitle: string | null
  employmentStartDate: string | null
}

export type SmeFinancials = {
  annualTurnover: DecimalValue
  monthlyTurnover: DecimalValue
  operatingExpenses: DecimalValue
  monthlyCashFlow: DecimalValue
  businessLiabilities: DecimalValue
  authorisedToBorrow: boolean | null
  authorisedBorrowerName: string | null
  authorisedBorrowingLimit: DecimalValue
}

export type ObligationItem = {
  lender: string | null
  outstandingBalance: DecimalValue
  monthlyRepayment: DecimalValue
}

export type LoanApplicationDetail = {
  id: string | null
  reference: string | null
  customerId: string | null
  customerSegment: string | null
  productName: string | null
  status: string | null
  amount: DecimalValue
  currencyCode: string | null
  purpose: string | null
  tenure: number | null
  tenureUnit: string | null
  repaymentFrequency: string | null
  individualFinancials: IndividualFinancials | null
  smeFinancials: SmeFinancials | null
  obligations: ObligationItem[] | null
  submittedAt: string | null
}

export type IndividualProfile = {
  fullName: string | null
  employmentStatus: string | null
  employerName: string | null
  occupation: string | null
  monthlyIncome: DecimalValue
  monthlyExpenses: DecimalValue
}

export type SmeProfile = {
  registeredBusinessName: string | null
  tradingName: string | null
  businessType: string | null
  businessSector: string | null
  annualTurnover: DecimalValue
  monthlyRevenue: DecimalValue
  operatingExpenses: DecimalValue
}

export type CustomerProfile = {
  id: string | null
  customerReference: string | null
  customerType: string | null
  status: string | null
  displayName: string | null
  email: string | null
  phoneNumber: string | null
  kycStatus: string | null
  riskClassification: string | null
  blacklisted: boolean | null
  blacklistReason: string | null
  complianceHold: boolean | null
  complianceHoldReason: string | null
  individual: IndividualProfile | null
  sme: SmeProfile | null
}

export type KycCheck = {
  id: string | null
  checkType: string | null
  outcome: string | null
  provider: string | null
  reference: string | null
  detail: string | null
  completedAt: string | null
}

export type KycReviewCase = {
  id: string | null
  caseType: string | null
  status: string | null
  mandatoryHold: boolean | null
  summary: string | null
  openedAt: string | null
}

export type KycDetail = {
  customerId: string | null
  kycStatus: string | null
  complianceHold: boolean | null
  complianceHoldReason: string | null
  disbursementAllowed: boolean | null
  disbursementBlockedReasons: string[] | null
  checks: KycCheck[] | null
  reviewCases: KycReviewCase[] | null
}

export type CreditRule = {
  id: string | null
  code: string | null
  name: string | null
  description: string | null
  segment: string | null
  productId: string | null
  ruleType: string | null
  mandatory: boolean | null
  exceptionAllowed: boolean | null
  threshold: DecimalValue
  failureOutcome: string | null
  policyVersion: string | null
  active: boolean | null
}

export type SaveCreditRuleRequest = {
  code: string
  name: string
  description: string
  segment: string
  productId?: string | null
  ruleType: string
  mandatory: boolean
  exceptionAllowed: boolean
  threshold: DecimalValue
  failureOutcome: string
  policyVersion: string
  active: boolean
}

export type RiskBand = {
  code: string | null
  minimumScore: DecimalValue
}

export type DecisionThresholds = {
  autoApproveMinimum: DecimalValue
  referMinimum: DecimalValue
}

export type ScoringComponentSpec = {
  code: string | null
  weight: DecimalValue
  metric: string | null
  direction: string | null
  best: DecimalValue
  worst: DecimalValue
}

export type ScoringVersion = {
  id: string | null
  versionNumber: number | null
  status: string | null
  weights: { components: ScoringComponentSpec[] | null; categoricalScores: object | null } | null
  riskCategories: RiskBand[] | null
  decisionThresholds: DecisionThresholds | null
  policyVersion: string | null
  changeReason: string | null
  activatedAt: string | null
}

export type ScoringModel = {
  id: string | null
  code: string | null
  name: string | null
  segment: string | null
  productId: string | null
  status: string | null
  currentVersion: ScoringVersion | null
  versions: ScoringVersion[] | null
}

export type RecommendRequest = {
  recommendation: AnalystRecommendation
  justification: string
  exceptionId?: string
}

export type QueueQuery = {
  decision?: string
  includeUnassigned: boolean
  page: number
  size: number
}

export type DashboardQuery = {
  startDate?: string
  endDate?: string
}
