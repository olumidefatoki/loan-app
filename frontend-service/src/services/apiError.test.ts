import axios, { type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { ApiRequestError, toApiRequestError } from './apiError'

describe('toApiRequestError', () => {
  it('maps the API error envelope onto field errors', () => {
    const error = new axios.AxiosError('Request failed')
    error.response = {
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config: {} as InternalAxiosRequestConfig,
      data: {
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        errors: [{ field: 'identifier', message: 'Enter your email or phone number' }],
        correlationId: 'cid-1',
        timestamp: '2026-12-12T12:00:00Z',
        path: '/api/v1/auth/login',
      },
    } as AxiosResponse

    const mapped = toApiRequestError(error)
    expect(mapped).toBeInstanceOf(ApiRequestError)
    expect(mapped.code).toBe('VALIDATION_ERROR')
    expect(mapped.fieldErrors).toEqual([{ field: 'identifier', message: 'Enter your email or phone number' }])
    expect(mapped.correlationId).toBe('cid-1')
  })

  it('reports a timeout without a response body', () => {
    const error = new axios.AxiosError('timeout')
    error.code = 'ECONNABORTED'
    expect(toApiRequestError(error).code).toBe('TIMEOUT')
  })

  it('reads a retry delay when the response sends one', () => {
    const error = new axios.AxiosError('Too many attempts')
    error.response = {
      status: 429,
      statusText: 'Too Many Requests',
      headers: { 'retry-after': '30' },
      config: {} as InternalAxiosRequestConfig,
      data: {
        success: false,
        code: 'RATE_LIMITED',
        message: 'Too many attempts. Try again later',
        errors: [],
        correlationId: 'cid-2',
        timestamp: '2026-12-12T12:00:00Z',
        path: '/api/v1/auth/forgot-password',
      },
    } as AxiosResponse

    expect(toApiRequestError(error).retryAfterSeconds).toBe(30)
  })
})
