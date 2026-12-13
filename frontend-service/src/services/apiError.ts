import axios from 'axios'
import type { ApiErrorBody, FieldViolation } from '../types/api'

export class ApiRequestError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors: FieldViolation[]
  readonly correlationId?: string
  readonly path?: string

  constructor(
    message: string,
    status: number,
    code: string,
    fieldErrors: FieldViolation[],
    correlationId?: string,
    path?: string,
  ) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
    this.correlationId = correlationId
    this.path = path
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const body = value as Partial<ApiErrorBody>
  return typeof body.code === 'string' && typeof body.message === 'string' && Array.isArray(body.errors)
}

export function toApiRequestError(error: unknown): ApiRequestError {
  if (error instanceof ApiRequestError) {
    return error
  }
  if (axios.isAxiosError(error)) {
    if (error.code === 'ERR_CANCELED') {
      return new ApiRequestError('The request was cancelled', 0, 'CANCELLED', [])
    }
    if (error.code === 'ECONNABORTED') {
      return new ApiRequestError('The request timed out. Try again.', 0, 'TIMEOUT', [])
    }
    const body = error.response?.data
    if (isApiErrorBody(body)) {
      return new ApiRequestError(
        body.message,
        error.response?.status ?? 0,
        body.code,
        body.errors,
        body.correlationId,
        body.path,
      )
    }
    if (!error.response) {
      return new ApiRequestError('The service could not be reached', 0, 'NETWORK', [])
    }
    return new ApiRequestError(
      'The request could not be completed',
      error.response.status,
      'UNKNOWN',
      [],
    )
  }
  return new ApiRequestError('The request could not be completed', 0, 'UNKNOWN', [])
}
