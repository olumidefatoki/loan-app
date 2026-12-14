import { compareDecimal } from '../loan-products/decimals'
import { toInternationalPhone } from '../customers/labels'
import type { ApplicationConstraints, ApplicationFormValues, DocumentRequirement } from './types'
import { WIZARD_STEPS, type WizardStepId } from './labels'
import { meetsCoverage, missingDocumentMessages, sumMoney } from './workflow'

export type StepIssue = {
  path: string
  message: string
}

const MONEY = /^\d+(\.\d{1,2})?$/
const PHONE = /^\+[1-9]\d{7,14}$/

function blank(value: string): boolean {
  return value.trim().length === 0
}

function moneyIssue(path: string, value: string, label: string, required: boolean, allowNegative = false): StepIssue | null {
  if (blank(value)) {
    return required ? { path, message: `${label} is required` } : null
  }
  const pattern = allowNegative ? /^-?\d+(\.\d{1,2})?$/ : MONEY
  if (!pattern.test(value.trim())) {
    return { path, message: `Enter ${label.toLowerCase()} with up to two decimal places` }
  }
  return null
}

function withinAmount(value: string, constraints: ApplicationConstraints): StepIssue | null {
  const amount = value.trim()
  if (!constraints.minimumAmount || !constraints.maximumAmount || !MONEY.test(amount)) {
    return null
  }
  const below = compareDecimal(amount, constraints.minimumAmount)
  const above = compareDecimal(amount, constraints.maximumAmount)
  if (Number.isNaN(below) || Number.isNaN(above) || below < 0 || above > 0) {
    return {
      path: 'amount',
      message: `Amount must be between ${constraints.minimumAmount} and ${constraints.maximumAmount}`,
    }
  }
  return null
}

function tenureIssue(value: string, constraints: ApplicationConstraints, required: boolean): StepIssue | null {
  if (blank(value)) {
    return required ? { path: 'tenure', message: 'Tenor is required' } : null
  }
  if (!/^\d+$/.test(value.trim())) {
    return { path: 'tenure', message: 'Enter the tenor in whole numbers' }
  }
  const tenure = Number(value.trim())
  if (tenure < 1 || tenure > 6000) {
    return { path: 'tenure', message: 'Tenor must be between 1 and 6000' }
  }
  if (constraints.minimumTenure != null && constraints.maximumTenure != null) {
    if (tenure < constraints.minimumTenure || tenure > constraints.maximumTenure) {
      const unit = constraints.tenureUnit?.toLowerCase() ?? 'periods'
      return {
        path: 'tenure',
        message: `Tenor must be between ${constraints.minimumTenure} and ${constraints.maximumTenure} ${unit}`,
      }
    }
  }
  return null
}

function todayIso(today = new Date()): string {
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

function rowBlank(fields: readonly string[]): boolean {
  return fields.every((field) => blank(field))
}

function termsIssues(values: ApplicationFormValues, constraints: ApplicationConstraints, continuing: boolean): StepIssue[] {
  const issues: StepIssue[] = []
  const amount = moneyIssue('amount', values.amount, 'Amount', continuing)
  if (amount) {
    issues.push(amount)
  } else if (!blank(values.amount) && compareDecimal(values.amount.trim(), '0') <= 0) {
    issues.push({ path: 'amount', message: 'Amount must be greater than zero' })
  } else if (!blank(values.amount)) {
    const range = withinAmount(values.amount, constraints)
    if (range) {
      issues.push(range)
    }
  }
  const tenure = tenureIssue(values.tenure, constraints, continuing)
  if (tenure) {
    issues.push(tenure)
  }
  return issues
}

function individualIssues(values: ApplicationFormValues, continuing: boolean, today: string): StepIssue[] {
  const issues: StepIssue[] = []
  for (const [path, label] of [
    ['monthlyIncome', 'Monthly income'],
    ['monthlyExpenses', 'Monthly expenses'],
  ] as const) {
    const issue = moneyIssue(path, values[path], label, continuing)
    if (issue) {
      issues.push(issue)
    }
  }
  const other = moneyIssue('otherIncome', values.otherIncome, 'Other income', false)
  if (other) {
    issues.push(other)
  }
  if (blank(values.employmentStatus)) {
    if (continuing) {
      issues.push({ path: 'employmentStatus', message: 'Employment status is required' })
    }
  } else if (!['EMPLOYED', 'SELF_EMPLOYED', 'UNEMPLOYED', 'RETIRED', 'STUDENT'].includes(values.employmentStatus)) {
    issues.push({ path: 'employmentStatus', message: 'Select an employment status' })
  }
  const needsEmployer = values.employmentStatus === 'EMPLOYED' || values.employmentStatus === 'SELF_EMPLOYED'
  if (needsEmployer && blank(values.employerName) && continuing) {
    issues.push({ path: 'employerName', message: 'Employer name is required' })
  }
  if (values.employerName.trim().length > 255) {
    issues.push({ path: 'employerName', message: 'Enter a shorter employer name' })
  }
  if (values.jobTitle.trim().length > 160) {
    issues.push({ path: 'jobTitle', message: 'Enter a shorter job title' })
  }
  if (!blank(values.employmentStartDate)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.employmentStartDate)) {
      issues.push({ path: 'employmentStartDate', message: 'Enter a start date' })
    } else if (values.employmentStartDate > today) {
      issues.push({ path: 'employmentStartDate', message: 'Employment start date cannot be in the future' })
    }
  }
  return issues
}

function smeIssues(values: ApplicationFormValues, continuing: boolean): StepIssue[] {
  const issues: StepIssue[] = []
  for (const [path, label, required] of [
    ['annualTurnover', 'Annual turnover', false],
    ['monthlyTurnover', 'Monthly turnover', false],
    ['operatingExpenses', 'Operating expenses', continuing],
    ['monthlyCashFlow', 'Monthly cash flow', continuing],
    ['businessLiabilities', 'Business liabilities', continuing],
    ['authorisedBorrowingLimit', 'Authorised borrowing limit', false],
  ] as const) {
    const issue = moneyIssue(path, values[path], label, required, path === 'monthlyCashFlow')
    if (issue) {
      issues.push(issue)
    }
  }
  if (continuing && blank(values.annualTurnover) && blank(values.monthlyTurnover)) {
    issues.push({ path: 'monthlyTurnover', message: 'Monthly turnover or annual turnover is required' })
  }
  if (continuing && !values.authorisedToBorrow) {
    issues.push({ path: 'authorisedToBorrow', message: 'An authorised person must approve this borrowing' })
  }
  if (continuing && blank(values.authorisedBorrowerName)) {
    issues.push({ path: 'authorisedBorrowerName', message: 'Authorised borrower name is required' })
  }
  if (values.authorisedBorrowerName.trim().length > 255) {
    issues.push({ path: 'authorisedBorrowerName', message: 'Enter a shorter name' })
  }
  if (
    !blank(values.authorisedBorrowingLimit) &&
    !blank(values.amount) &&
    MONEY.test(values.authorisedBorrowingLimit.trim()) &&
    MONEY.test(values.amount.trim()) &&
    compareDecimal(values.authorisedBorrowingLimit.trim(), values.amount.trim()) < 0
  ) {
    issues.push({
      path: 'authorisedBorrowingLimit',
      message: 'The authorised borrowing limit is below the requested amount',
    })
  }
  return issues
}

function financialIssues(values: ApplicationFormValues, constraints: ApplicationConstraints, continuing: boolean, today: string): StepIssue[] {
  if (constraints.segment === 'SME') {
    return smeIssues(values, continuing)
  }
  if (constraints.segment === 'INDIVIDUAL') {
    return individualIssues(values, continuing, today)
  }
  return continuing ? [{ path: 'monthlyIncome', message: 'The customer segment is required before financial details' }] : []
}

function purposeIssues(values: ApplicationFormValues, continuing: boolean): StepIssue[] {
  const purpose = values.purpose.trim()
  if (purpose.length === 0) {
    return continuing ? [{ path: 'purpose', message: 'Loan purpose is required' }] : []
  }
  if (purpose.length > 500) {
    return [{ path: 'purpose', message: 'Use 500 characters or fewer' }]
  }
  return []
}

function obligationIssues(values: ApplicationFormValues): StepIssue[] {
  const issues: StepIssue[] = []
  if (values.obligations.length > 20) {
    issues.push({ path: 'obligations', message: 'At most 20 existing obligations can be declared' })
  }
  values.obligations.forEach((row, index) => {
    if (rowBlank([row.lender, row.outstandingBalance, row.monthlyRepayment])) {
      return
    }
    if (blank(row.lender)) {
      issues.push({ path: `obligations.${index}.lender`, message: 'Lender is required' })
    } else if (row.lender.trim().length > 160) {
      issues.push({ path: `obligations.${index}.lender`, message: 'Enter a shorter lender name' })
    }
    const balance = moneyIssue(`obligations.${index}.outstandingBalance`, row.outstandingBalance, 'Outstanding balance', true)
    const repayment = moneyIssue(`obligations.${index}.monthlyRepayment`, row.monthlyRepayment, 'Monthly repayment', true)
    if (balance) {
      issues.push(balance)
    }
    if (repayment) {
      issues.push(repayment)
    }
  })
  return issues
}

function guarantorIssues(values: ApplicationFormValues, constraints: ApplicationConstraints, continuing: boolean): StepIssue[] {
  if (!constraints.guarantorRequired && values.guarantors.every((row) => rowBlank([row.fullName, row.phoneNumber, row.email, row.relationship, row.occupation, row.addressLine]))) {
    return []
  }
  const issues: StepIssue[] = []
  const phones = new Set<string>()
  let complete = 0
  if (values.guarantors.length > 20) {
    issues.push({ path: 'guarantors', message: 'At most 20 guarantors can be declared' })
  }
  values.guarantors.forEach((row, index) => {
    if (rowBlank([row.fullName, row.phoneNumber, row.email, row.relationship, row.occupation, row.addressLine])) {
      return
    }
    let rowComplete = true
    if (blank(row.fullName)) {
      rowComplete = false
      issues.push({ path: `guarantors.${index}.fullName`, message: 'Guarantor name is required' })
    }
    const phone = toInternationalPhone(row.phoneNumber)
    if (!PHONE.test(phone)) {
      rowComplete = false
      issues.push({ path: `guarantors.${index}.phoneNumber`, message: 'Use the international format, for example +2348012345678' })
    } else if (phones.has(phone)) {
      issues.push({ path: `guarantors.${index}.phoneNumber`, message: 'Each guarantor must have a distinct phone number' })
    } else {
      phones.add(phone)
    }
    if (!blank(row.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email.trim())) {
      rowComplete = false
      issues.push({ path: `guarantors.${index}.email`, message: 'Enter a valid email address' })
    }
    if (blank(row.relationship)) {
      rowComplete = false
      issues.push({ path: `guarantors.${index}.relationship`, message: 'Relationship is required' })
    }
    if (rowComplete) {
      complete += 1
    }
  })
  if (continuing && constraints.guarantorRequired && complete < constraints.minimumGuarantors) {
    issues.push({
      path: 'guarantors',
      message: `At least ${constraints.minimumGuarantors} guarantor is required`,
    })
  }
  return issues
}

function collateralIssues(values: ApplicationFormValues, constraints: ApplicationConstraints, continuing: boolean): StepIssue[] {
  const showCollateral = constraints.secured || constraints.collateralRules.length > 0 || values.collaterals.length > 0
  if (!showCollateral) {
    return []
  }
  const issues: StepIssue[] = []
  const allowed = new Set(constraints.collateralRules.map((rule) => rule.collateralType))
  if (values.collaterals.length > 20) {
    issues.push({ path: 'collaterals', message: 'At most 20 collateral items can be declared' })
  }
  values.collaterals.forEach((row, index) => {
    if (rowBlank([row.collateralType, row.description, row.estimatedValue, row.ownerName, row.location])) {
      return
    }
    if (blank(row.collateralType)) {
      issues.push({ path: `collaterals.${index}.collateralType`, message: 'Collateral type is required' })
    } else if (!/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(row.collateralType.trim())) {
      issues.push({ path: `collaterals.${index}.collateralType`, message: 'Use a collateral code such as PROPERTY' })
    } else if (allowed.size > 0 && !allowed.has(row.collateralType.trim())) {
      issues.push({
        path: `collaterals.${index}.collateralType`,
        message: `This product does not accept ${row.collateralType.trim()}`,
      })
    }
    const value = moneyIssue(`collaterals.${index}.estimatedValue`, row.estimatedValue, 'Estimated value', true)
    if (value) {
      issues.push(value)
    } else if (!blank(row.estimatedValue) && compareDecimal(row.estimatedValue.trim(), '0') <= 0) {
      issues.push({ path: `collaterals.${index}.estimatedValue`, message: 'Estimated value must be greater than zero' })
    }
    if (blank(row.ownerName)) {
      issues.push({ path: `collaterals.${index}.ownerName`, message: 'Owner name is required' })
    }
  })
  if (!continuing || blank(values.amount) || !MONEY.test(values.amount.trim())) {
    return issues
  }
  for (const rule of constraints.collateralRules) {
    if (!rule.mandatory || !rule.minimumCoveragePercent) {
      continue
    }
    const covered = sumMoney(
      values.collaterals
        .filter((row) => row.collateralType.trim() === rule.collateralType && MONEY.test(row.estimatedValue.trim()))
        .map((row) => row.estimatedValue.trim()),
    )
    if (!covered || !meetsCoverage(values.amount.trim(), rule.minimumCoveragePercent, covered)) {
      issues.push({
        path: 'collaterals',
        message: `${rule.collateralType} must cover at least ${rule.minimumCoveragePercent}% of the loan amount`,
      })
    }
  }
  return issues
}

function repaymentIssues(values: ApplicationFormValues, constraints: ApplicationConstraints, continuing: boolean): StepIssue[] {
  const issues: StepIssue[] = []
  if (blank(values.repaymentFrequency)) {
    if (continuing) {
      issues.push({ path: 'repaymentFrequency', message: 'Repayment frequency is required' })
    }
  } else if (constraints.repaymentFrequency && values.repaymentFrequency !== constraints.repaymentFrequency) {
    issues.push({ path: 'repaymentFrequency', message: `This product is repaid ${constraints.repaymentFrequency}` })
  }
  if (blank(values.disbursementAccountId)) {
    if (continuing) {
      issues.push({ path: 'disbursementAccountId', message: 'A verified disbursement account is required' })
    }
  }
  issues.push(...obligationIssues(values), ...guarantorIssues(values, constraints, continuing), ...collateralIssues(values, constraints, continuing))
  return issues
}

export function collectStepIssues(
  step: WizardStepId,
  values: ApplicationFormValues,
  constraints: ApplicationConstraints,
  mode: 'draft' | 'continue',
  today = todayIso(),
): StepIssue[] {
  const continuing = mode === 'continue'
  if (step === 'terms') {
    return termsIssues(values, constraints, continuing)
  }
  if (step === 'financials') {
    return financialIssues(values, constraints, continuing, today)
  }
  if (step === 'purpose') {
    return purposeIssues(values, continuing)
  }
  if (step === 'repayment') {
    return repaymentIssues(values, constraints, continuing)
  }
  return []
}

export function reviewIssues(
  values: ApplicationFormValues,
  constraints: ApplicationConstraints,
  documents: readonly DocumentRequirement[] | null | undefined,
  today = todayIso(),
): string[] {
  const steps: WizardStepId[] = ['terms', 'financials', 'purpose', 'repayment']
  const fieldMessages = steps.flatMap((step) => collectStepIssues(step, values, constraints, 'continue', today).map((issue) => issue.message))
  return [...new Set([...fieldMessages, ...missingDocumentMessages(documents)])]
}

export function stepTitle(step: number, segment: string | null | undefined): string {
  const titles = [
    'Select customer',
    'Select loan product',
    'Loan amount and tenor',
    segment === 'SME' ? 'Business financial information' : 'Applicant financial information',
    'Loan purpose',
    'Repayment information',
    'Upload documents',
    'Review application',
    'Submit application',
  ]
  return titles[step] ?? WIZARD_STEPS[step]?.label ?? 'Loan application'
}
