import { toInternationalPhone } from '../customers/labels'
import type {
  ApplicationConstraints,
  ApplicationFormValues,
  CollateralForm,
  GuarantorForm,
  LoanApplication,
  ObligationForm,
  SaveLoanApplicationRequest,
} from './types'
import type { WizardStepId } from './labels'

function blankToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

function rowBlank(fields: readonly string[]): boolean {
  return fields.every((field) => field.trim().length === 0)
}

export function emptyApplicationForm(): ApplicationFormValues {
  return {
    amount: '',
    tenure: '',
    purpose: '',
    repaymentFrequency: '',
    disbursementAccountId: '',
    monthlyIncome: '',
    otherIncome: '',
    monthlyExpenses: '',
    employmentStatus: '',
    employerName: '',
    jobTitle: '',
    employmentStartDate: '',
    annualTurnover: '',
    monthlyTurnover: '',
    operatingExpenses: '',
    monthlyCashFlow: '',
    businessLiabilities: '',
    authorisedToBorrow: false,
    authorisedBorrowerName: '',
    authorisedBorrowingLimit: '',
    obligations: [],
    guarantors: [],
    collaterals: [],
  }
}

function money(value: string | null | undefined): string {
  return value?.trim() ?? ''
}

export function applicationToForm(application: LoanApplication): ApplicationFormValues {
  const income = application.individualFinancials
  const business = application.smeFinancials
  return {
    amount: money(application.amount),
    tenure: application.tenure == null ? '' : String(application.tenure),
    purpose: application.purpose ?? '',
    repaymentFrequency: application.repaymentFrequency ?? '',
    disbursementAccountId: application.disbursementAccountId ?? '',
    monthlyIncome: money(income?.monthlyIncome),
    otherIncome: money(income?.otherIncome),
    monthlyExpenses: money(income?.monthlyExpenses),
    employmentStatus: income?.employmentStatus ?? '',
    employerName: income?.employerName ?? '',
    jobTitle: income?.jobTitle ?? '',
    employmentStartDate: income?.employmentStartDate ?? '',
    annualTurnover: money(business?.annualTurnover),
    monthlyTurnover: money(business?.monthlyTurnover),
    operatingExpenses: money(business?.operatingExpenses),
    monthlyCashFlow: money(business?.monthlyCashFlow),
    businessLiabilities: money(business?.businessLiabilities),
    authorisedToBorrow: business?.authorisedToBorrow === true,
    authorisedBorrowerName: business?.authorisedBorrowerName ?? '',
    authorisedBorrowingLimit: money(business?.authorisedBorrowingLimit),
    obligations: (application.obligations ?? []).map((item) => ({
      lender: item.lender ?? '',
      outstandingBalance: money(item.outstandingBalance),
      monthlyRepayment: money(item.monthlyRepayment),
    })),
    guarantors: (application.guarantors ?? []).map((item) => ({
      fullName: item.fullName ?? '',
      phoneNumber: item.phoneNumber ?? '',
      email: item.email ?? '',
      relationship: item.relationship ?? '',
      occupation: item.occupation ?? '',
      addressLine: item.addressLine ?? '',
    })),
    collaterals: (application.collaterals ?? []).map((item) => ({
      collateralType: item.collateralType ?? '',
      description: item.description ?? '',
      estimatedValue: money(item.estimatedValue),
      ownerName: item.ownerName ?? '',
      location: item.location ?? '',
    })),
  }
}

export function createDraftPayload(input: { customerId?: string | null; productId: string }): SaveLoanApplicationRequest {
  const body: SaveLoanApplicationRequest = { productId: input.productId }
  if (input.customerId) {
    body.customerId = input.customerId
  }
  return body
}

function obligations(rows: ObligationForm[]) {
  return rows
    .filter((row) => !rowBlank([row.lender, row.outstandingBalance, row.monthlyRepayment]))
    .map((row) => ({
      lender: row.lender.trim(),
      outstandingBalance: row.outstandingBalance.trim(),
      monthlyRepayment: row.monthlyRepayment.trim(),
    }))
}

function guarantors(rows: GuarantorForm[]) {
  return rows
    .filter((row) => !rowBlank([row.fullName, row.phoneNumber, row.email, row.relationship, row.occupation, row.addressLine]))
    .map((row) => ({
      fullName: row.fullName.trim(),
      phoneNumber: toInternationalPhone(row.phoneNumber),
      email: blankToNull(row.email),
      relationship: row.relationship.trim(),
      occupation: blankToNull(row.occupation),
      addressLine: blankToNull(row.addressLine),
    }))
}

function collaterals(rows: CollateralForm[]) {
  return rows
    .filter((row) => !rowBlank([row.collateralType, row.description, row.estimatedValue, row.ownerName, row.location]))
    .map((row) => ({
      collateralType: row.collateralType.trim(),
      description: blankToNull(row.description),
      estimatedValue: row.estimatedValue.trim(),
      ownerName: row.ownerName.trim(),
      location: blankToNull(row.location),
    }))
}

export function payloadForStep(
  step: WizardStepId,
  values: ApplicationFormValues,
  constraints: ApplicationConstraints,
): SaveLoanApplicationRequest | null {
  if (step === 'terms') {
    const body: SaveLoanApplicationRequest = {}
    if (values.amount.trim()) {
      body.amount = values.amount.trim()
    }
    if (values.tenure.trim()) {
      body.tenure = Number(values.tenure.trim())
    }
    return body
  }
  if (step === 'financials') {
    if (constraints.segment === 'SME') {
      return {
        smeFinancials: {
          annualTurnover: blankToNull(values.annualTurnover),
          monthlyTurnover: blankToNull(values.monthlyTurnover),
          operatingExpenses: blankToNull(values.operatingExpenses),
          monthlyCashFlow: blankToNull(values.monthlyCashFlow),
          businessLiabilities: blankToNull(values.businessLiabilities),
          authorisedToBorrow: values.authorisedToBorrow,
          authorisedBorrowerName: blankToNull(values.authorisedBorrowerName),
          authorisedBorrowingLimit: blankToNull(values.authorisedBorrowingLimit),
        },
      }
    }
    return {
      individualFinancials: {
        monthlyIncome: blankToNull(values.monthlyIncome),
        otherIncome: blankToNull(values.otherIncome),
        monthlyExpenses: blankToNull(values.monthlyExpenses),
        employmentStatus: blankToNull(values.employmentStatus),
        employerName: blankToNull(values.employerName),
        jobTitle: blankToNull(values.jobTitle),
        employmentStartDate: blankToNull(values.employmentStartDate),
      },
    }
  }
  if (step === 'purpose') {
    return { purpose: values.purpose.trim() }
  }
  if (step === 'repayment') {
    const body: SaveLoanApplicationRequest = { obligations: obligations(values.obligations) }
    const frequency = values.repaymentFrequency.trim() || constraints.repaymentFrequency || ''
    if (frequency) {
      body.repaymentFrequency = frequency
    }
    if (values.disbursementAccountId.trim()) {
      body.disbursementAccountId = values.disbursementAccountId.trim()
    }
    if (constraints.guarantorRequired || values.guarantors.length > 0) {
      body.guarantors = guarantors(values.guarantors)
    }
    if (constraints.secured || constraints.collateralRules.length > 0 || values.collaterals.length > 0) {
      body.collaterals = collaterals(values.collaterals)
    }
    return body
  }
  return null
}
