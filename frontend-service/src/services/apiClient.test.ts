import MockAdapter from 'axios-mock-adapter'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setSession } from '../store/sessionStore'
import { api, bare } from './apiClient'
import { ApiRequestError } from './apiError'

const success = <T,>(data: T) => ({
  success: true,
  code: 'OK',
  message: 'Success',
  data,
  correlationId: 'cid',
  timestamp: '2026-12-12T12:00:00Z',
})

const failure = (code: string, message: string, path: string) => ({
  success: false,
  code,
  message,
  errors: [],
  correlationId: 'cid',
  timestamp: '2026-12-12T12:00:00Z',
  path,
})

describe('api client', () => {
  let apiMock: MockAdapter
  let refreshMock: MockAdapter

  beforeEach(() => {
    apiMock = new MockAdapter(api)
    refreshMock = new MockAdapter(bare)
  })

  afterEach(() => {
    apiMock.restore()
    refreshMock.restore()
  })

  it('returns field errors from a validation response', async () => {
    apiMock.onPost('/api/v1/auth/login').reply(400, {
      ...failure('VALIDATION_ERROR', 'Request validation failed', '/api/v1/auth/login'),
      errors: [{ field: 'password', message: 'Enter your password' }],
    })

    await expect(api.post('/api/v1/auth/login', { identifier: 'ada', password: '' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      fieldErrors: [{ field: 'password', message: 'Enter your password' }],
    })
  })

  it('refreshes once after an expired access token and retries', async () => {
    setSession({
      accessToken: 'expired-access',
      refreshToken: 'refresh-1',
      expiresInSeconds: 1,
      sessionId: 'session-1',
      principalType: 'STAFF',
    })
    apiMock.onGet('/api/v1/auth/me').replyOnce(401, failure('TOKEN_EXPIRED', 'The access token has expired', '/api/v1/auth/me'))
    apiMock.onGet('/api/v1/auth/me').replyOnce(200, success({ id: 'user-1' }))
    refreshMock.onPost('/api/v1/admin/auth/refresh-token').reply(200, success({
      tokenType: 'Bearer',
      accessToken: 'new-access',
      refreshToken: 'refresh-2',
      expiresIn: 900,
      sessionId: 'session-1',
      mfaRequired: false,
    }))

    const response = await api.get('/api/v1/auth/me')

    expect(response.data.data).toEqual({ id: 'user-1' })
    expect(refreshMock.history.post).toHaveLength(1)
    expect(apiMock.history.get).toHaveLength(2)
    expect(apiMock.history.get[1]?.headers?.Authorization).toBe('Bearer new-access')
  })

  it('ends the session when a refresh token is reused and does not retry again', async () => {
    setSession({
      accessToken: 'expired-access',
      refreshToken: 'refresh-1',
      expiresInSeconds: 1,
      sessionId: 'session-1',
      principalType: 'STAFF',
    })
    apiMock.onGet('/api/v1/auth/me').reply(401, failure('TOKEN_EXPIRED', 'The access token has expired', '/api/v1/auth/me'))
    refreshMock.onPost('/api/v1/admin/auth/refresh-token').reply(
      401,
      failure('TOKEN_REUSE', 'The refresh token has been reused', '/api/v1/admin/auth/refresh-token'),
    )

    await expect(api.get('/api/v1/auth/me')).rejects.toBeInstanceOf(ApiRequestError)
    expect(refreshMock.history.post).toHaveLength(1)
    expect(sessionStorage.getItem('mfb.refresh')).toBeNull()
  })
})
