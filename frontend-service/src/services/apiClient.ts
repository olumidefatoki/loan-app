import axios, { type InternalAxiosRequestConfig } from 'axios'
import { env } from '../config/env'
import { clearSession, getAccessToken, readRefresh, setSession } from '../store/sessionStore'
import type { ApiSuccess } from '../types/api'
import type { AuthTokenResponse } from '../types/auth'
import { createCorrelationId } from '../utils/correlation'
import { ApiRequestError, toApiRequestError } from './apiError'

const AUTH_PATHS = [
  '/api/v1/auth/register',
  '/api/v1/auth/verify-otp',
  '/api/v1/auth/login',
  '/api/v1/auth/refresh-token',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
  '/api/v1/admin/auth/login',
  '/api/v1/admin/auth/mfa/verify',
  '/api/v1/admin/auth/refresh-token',
]

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean }

const SESSION_ENDING_CODES = new Set(['TOKEN_REUSE', 'TOKEN_REVOKED'])

export const bare = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.requestTimeoutMs,
  withCredentials: false,
})

export const api = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.requestTimeoutMs,
  withCredentials: false,
})

let refreshing: Promise<string> | null = null

function isAuthPath(url: string | undefined): boolean {
  if (!url) {
    return false
  }
  return AUTH_PATHS.some((path) => url.includes(path))
}

export function refreshAccessToken(): Promise<string> {
  if (!refreshing) {
    refreshing = performRefresh().finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

async function performRefresh(): Promise<string> {
  const current = readRefresh()
  if (!current) {
    throw new ApiRequestError('The session has expired', 401, 'TOKEN_EXPIRED', [])
  }
  const url =
    current.principalType === 'STAFF'
      ? '/api/v1/admin/auth/refresh-token'
      : '/api/v1/auth/refresh-token'
  try {
    const response = await bare.post<ApiSuccess<AuthTokenResponse>>(
      url,
      { refreshToken: current.refreshToken },
      { headers: { 'X-Correlation-Id': createCorrelationId() } },
    )
    const data = response.data.data
    if (!data?.accessToken || !data.refreshToken || !data.sessionId || data.expiresIn == null) {
      clearSession()
      throw new ApiRequestError('The session could not be renewed', 401, 'UNAUTHORIZED', [])
    }
    setSession({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      expiresInSeconds: data.expiresIn,
      sessionId: data.sessionId,
      principalType: current.principalType,
    })
    return data.accessToken
  } catch (error) {
    const apiError = toApiRequestError(error)
    if (
      apiError.status === 401 ||
      SESSION_ENDING_CODES.has(apiError.code) ||
      apiError.code === 'TOKEN_EXPIRED'
    ) {
      clearSession()
    }
    throw apiError
  }
}

api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  if (!config.headers.has('X-Correlation-Id')) {
    config.headers.set('X-Correlation-Id', createCorrelationId())
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const apiError = toApiRequestError(error)
    const config = axios.isAxiosError(error) ? (error.config as RetriableConfig | undefined) : undefined
    const canRefresh =
      apiError.status === 401 &&
      apiError.code === 'TOKEN_EXPIRED' &&
      config &&
      !config._retry &&
      !isAuthPath(config.url)

    if (canRefresh && config) {
      config._retry = true
      try {
        await refreshAccessToken()
        return api.request(config)
      } catch (refreshError) {
        return Promise.reject(toApiRequestError(refreshError))
      }
    }

    if (SESSION_ENDING_CODES.has(apiError.code)) {
      clearSession()
    }
    return Promise.reject(apiError)
  },
)
