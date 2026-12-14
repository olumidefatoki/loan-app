import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiRequestError } from '../../services/apiError'
import { formErrorMessage } from '../../utils/forms'

export function applyCollateralFieldErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>): boolean {
  if (!(error instanceof ApiRequestError)) {
    return false
  }
  let applied = false
  for (const violation of error.fieldErrors) {
    if (!violation.field) {
      continue
    }
    setError(violation.field as Path<T>, { message: violation.message })
    applied = true
  }
  return applied
}

export function collateralErrorText(error: unknown, fallback: string): string {
  return formErrorMessage(error, fallback)
}
