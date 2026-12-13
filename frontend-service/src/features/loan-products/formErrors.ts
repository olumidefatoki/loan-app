import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiRequestError } from '../../services/apiError'

export function applyProductFieldErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>): boolean {
  if (!(error instanceof ApiRequestError)) {
    return false
  }
  let applied = false
  for (const violation of error.fieldErrors) {
    if (!violation.field) {
      continue
    }
    const field = violation.field.replace(/^terms\./, '')
    setError(field as Path<T>, { message: violation.message })
    applied = true
  }
  return applied
}
