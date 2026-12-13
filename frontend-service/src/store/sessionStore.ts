import type { PrincipalType } from '../types/auth'

const REFRESH_KEY = 'mfb.refresh'

export type RefreshSession = {
  refreshToken: string
  principalType: PrincipalType
  sessionId: string
}

type AccessSession = {
  accessToken: string
  expiresAtEpochMs: number
  principalType: PrincipalType
  sessionId: string
}

type SessionListener = () => void

let access: AccessSession | null = null
const listeners = new Set<SessionListener>()

function isPrincipal(value: unknown): value is PrincipalType {
  return value === 'STAFF' || value === 'CUSTOMER'
}

export function getAccessToken(): string | null {
  return access?.accessToken ?? null
}

export function getPrincipalType(): PrincipalType | null {
  return access?.principalType ?? readRefresh()?.principalType ?? null
}

export function readRefresh(): RefreshSession | null {
  const raw = sessionStorage.getItem(REFRESH_KEY)
  if (!raw) {
    return null
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) {
      sessionStorage.removeItem(REFRESH_KEY)
      return null
    }
    const record = parsed as Partial<RefreshSession>
    if (!record.refreshToken || !record.sessionId || !isPrincipal(record.principalType)) {
      sessionStorage.removeItem(REFRESH_KEY)
      return null
    }
    return {
      refreshToken: record.refreshToken,
      principalType: record.principalType,
      sessionId: record.sessionId,
    }
  } catch {
    sessionStorage.removeItem(REFRESH_KEY)
    return null
  }
}

export function setSession(tokens: {
  accessToken: string
  refreshToken: string
  expiresInSeconds: number
  sessionId: string
  principalType: PrincipalType
}): void {
  access = {
    accessToken: tokens.accessToken,
    expiresAtEpochMs: Date.now() + tokens.expiresInSeconds * 1000,
    principalType: tokens.principalType,
    sessionId: tokens.sessionId,
  }
  const stored: RefreshSession = {
    refreshToken: tokens.refreshToken,
    principalType: tokens.principalType,
    sessionId: tokens.sessionId,
  }
  sessionStorage.setItem(REFRESH_KEY, JSON.stringify(stored))
  notify()
}

export function clearSession(): void {
  access = null
  sessionStorage.removeItem(REFRESH_KEY)
  notify()
}

export function subscribeSession(listener: SessionListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function notify(): void {
  for (const listener of listeners) {
    listener()
  }
}
