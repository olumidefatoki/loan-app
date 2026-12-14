import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiRequestError } from '../../services/apiError'
import { formErrorMessage } from '../../utils/forms'

const FIELD_ALIASES: Record<string, string> = {
  'individualFinancials.monthlyIncome': 'monthlyIncome',
  'individualFinancials.otherIncome': 'otherIncome',
  'individualFinancials.monthlyExpenses': 'monthlyExpenses',
  'individualFinancials.employmentStatus': 'employmentStatus',
  'individualFinancials.employerName': 'employerName',
  'individualFinancials.jobTitle': 'jobTitle',
  'individualFinancials.employmentStartDate': 'employmentStartDate',
  'smeFinancials.annualTurnover': 'annualTurnover',
  'smeFinancials.monthlyTurnover': 'monthlyTurnover',
  'smeFinancials.operatingExpenses': 'operatingExpenses',
  'smeFinancials.monthlyCashFlow': 'monthlyCashFlow',
  'smeFinancials.businessLiabilities': 'businessLiabilities',
  'smeFinancials.authorisedToBorrow': 'authorisedToBorrow',
  'smeFinancials.authorisedBorrowerName': 'authorisedBorrowerName',
  'smeFinancials.authorisedBorrowingLimit': 'authorisedBorrowingLimit',
}

export function applicationFieldPath(field: string): string {
  const normalised = field.replace(/\[(\d+)\]/g, '.$1')
  return FIELD_ALIASES[normalised] ?? normalised
}

export function applyApplicationFieldErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>): boolean {
  if (!(error instanceof ApiRequestError)) {
    return false
  }
  let applied = false
  for (const violation of error.fieldErrors) {
    if (!violation.field) {
      continue
    }
    setError(applicationFieldPath(violation.field) as Path<T>, { message: violation.message })
    applied = true
  }
  return applied
}

export function applicationErrorText(error: unknown, fallback: string): string {
  if (error instanceof ApiRequestError) {
    const details = error.fieldErrors.map((item) => item.message).filter((message) => message.length > 0)
    if (details.length > 0) {
      return [error.message, ...details].join(' ')
    }
    return error.message || fallback
  }
  return formErrorMessage(error, fallback)
}
