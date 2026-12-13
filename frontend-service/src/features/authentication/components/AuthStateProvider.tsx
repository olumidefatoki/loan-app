import type { ReactNode } from 'react'
import type { AuthContextValue } from '../types/session'
import { AuthContext } from '../hooks/auth-context'

type AuthStateProviderProps = {
  value: AuthContextValue
  children: ReactNode
}

export function AuthStateProvider({ value, children }: AuthStateProviderProps) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
