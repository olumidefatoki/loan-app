import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiRequestError } from '../services/apiError'

export function applyApiFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
): boolean {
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

export function formErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiRequestError && error.message) {
    return error.message
  }
  return fallback
}
