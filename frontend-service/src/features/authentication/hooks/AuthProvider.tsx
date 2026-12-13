import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { queryClient } from '../../../app/queryClient'
import { refreshAccessToken } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import * as authApi from '../../../services/authService'
import { clearSession, getAccessToken, getPrincipalType, readRefresh, setSession, subscribeSession } from '../../../store/sessionStore'
import type { AuthTokenResponse, LoginRequest, MfaVerifyRequest, PrincipalType, RegisterCustomerRequest, ResetPasswordRequest, UserResponse, VerifyOtpRequest } from '../../../types/auth'
import type { AuthContextValue, AuthStatus, StaffLoginResult } from '../types/session'
import { AuthContext } from './auth-context'

type AuthProviderProps = {
  children: ReactNode
}

async function establishSession(tokens: AuthTokenResponse, principalType: PrincipalType): Promise<UserResponse> {
  if (!tokens.accessToken || !tokens.refreshToken || !tokens.sessionId || tokens.expiresIn == null) {
    throw new ApiRequestError('Sign in did not return a session', 401, 'UNAUTHORIZED', [])
  }
  setSession({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresInSeconds: tokens.expiresIn,
    sessionId: tokens.sessionId,
    principalType,
  })
  try {
    return await authApi.currentUser()
  } catch (error) {
    clearSession('logout')
    throw error
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>(() => (readRefresh() ? 'unknown' : 'anonymous'))
  const [user, setUser] = useState<UserResponse | null>(null)

  useEffect(() => {
    return subscribeSession(() => {
      if (!getAccessToken() && !readRefresh()) {
        setUser(null)
        setStatus('anonymous')
        queryClient.clear()
      }
    })
  }, [])

  useEffect(() => {
    if (!readRefresh()) {
      return
    }
    let active = true
    void (async () => {
      try {
        await refreshAccessToken()
        const next = await authApi.currentUser()
        if (!active) {
          return
        }
        setUser(next)
        setStatus('authenticated')
      } catch {
        if (!active) {
          return
        }
        clearSession()
        setUser(null)
        setStatus('anonymous')
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const loginStaff = useCallback(async (input: LoginRequest): Promise<StaffLoginResult> => {
    const tokens = await authApi.loginStaff(input)
    if (tokens.mfaRequired) {
      if (!tokens.mfaToken) {
        throw new ApiRequestError(
          'Multi-factor authentication must be enrolled before this account can sign in',
          403,
          'MFA_ENROLLMENT_REQUIRED',
          [],
        )
      }
      return { status: 'mfa', mfaToken: tokens.mfaToken }
    }
    const next = await establishSession(tokens, 'STAFF')
    setUser(next)
    setStatus('authenticated')
    return { status: 'authenticated' }
  }, [])

  const verifyStaffMfa = useCallback(async (input: MfaVerifyRequest) => {
    const tokens = await authApi.verifyStaffMfa(input)
    const next = await establishSession(tokens, 'STAFF')
    setUser(next)
    setStatus('authenticated')
  }, [])

  const loginCustomer = useCallback(async (input: LoginRequest) => {
    const tokens = await authApi.loginCustomer(input)
    const next = await establishSession(tokens, 'CUSTOMER')
    setUser(next)
    setStatus('authenticated')
  }, [])

  const registerCustomer = useCallback(async (input: RegisterCustomerRequest) => {
    return authApi.registerCustomer(input)
  }, [])

  const verifyOtp = useCallback(async (input: VerifyOtpRequest) => {
    const response = await authApi.verifyOtp(input)
    return response.message
  }, [])

  const forgotPassword = useCallback(async (identifier: string) => {
    const response = await authApi.forgotPassword({ identifier })
    return response.message
  }, [])

  const resetPassword = useCallback(async (input: ResetPasswordRequest) => {
    const response = await authApi.resetPassword(input)
    return response.message
  }, [])

  const logout = useCallback(async () => {
    const principal = user?.principalType ?? getPrincipalType()
    try {
      if (principal === 'STAFF') {
        await authApi.logoutStaff()
      } else if (principal === 'CUSTOMER') {
        await authApi.logoutCustomer()
      }
    } catch {
      // The browser session still ends when the server cannot be reached.
    } finally {
      clearSession('logout')
      setUser(null)
      setStatus('anonymous')
      queryClient.clear()
    }
  }, [user])

  const discardLocalSession = useCallback(() => {
    clearSession('logout')
    setUser(null)
    setStatus('anonymous')
    queryClient.clear()
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      loginStaff,
      verifyStaffMfa,
      loginCustomer,
      registerCustomer,
      verifyOtp,
      forgotPassword,
      resetPassword,
      logout,
      discardLocalSession,
    }),
    [
      status,
      user,
      loginStaff,
      verifyStaffMfa,
      loginCustomer,
      registerCustomer,
      verifyOtp,
      forgotPassword,
      resetPassword,
      logout,
      discardLocalSession,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
