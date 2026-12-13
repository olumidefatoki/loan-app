import axios from 'axios'
import type { ApiErrorBody, FieldViolation } from '../types/api'

export class ApiRequestError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors: FieldViolation[]
  readonly correlationId?: string
  readonly path?: string
  readonly retryAfterSeconds?: number

  constructor(
    message: string,
    status: number,
    code: string,
    fieldErrors: FieldViolation[],
    correlationId?: string,
    path?: string,
    retryAfterSeconds?: number,
  ) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
    this.correlationId = correlationId
    this.path = path
    this.retryAfterSeconds = retryAfterSeconds
  }
}

function retryAfterSeconds(headers: unknown): number | undefined {
  if (typeof headers !== 'object' || headers === null) {
    return undefined
  }
  const bag = headers as { get?: (name: string) => unknown; 'retry-after'?: unknown }
  const raw = typeof bag.get === 'function' ? bag.get('retry-after') : bag['retry-after']
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.ceil(raw)
  }
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return undefined
  }
  const seconds = Number(raw)
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.ceil(seconds)
  }
  const until = Date.parse(raw)
  if (Number.isNaN(until)) {
    return undefined
  }
  const delta = Math.ceil((until - Date.now()) / 1000)
  return delta > 0 ? delta : undefined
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
        retryAfterSeconds(error.response?.headers),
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
