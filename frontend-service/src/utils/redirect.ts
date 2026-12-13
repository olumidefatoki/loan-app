import type { PrincipalType } from '../types/auth'

export function safeReturnPath(value: unknown, principal: PrincipalType): string {
  const fallback = principal === 'CUSTOMER' ? '/customer' : '/staff'
  if (typeof value !== 'string') {
    return fallback
  }
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\') || value.includes('://')) {
    return fallback
  }
  if (value.includes('?') || value.includes('#')) {
    return fallback
  }
  if (principal === 'CUSTOMER' && !value.startsWith('/customer')) {
    return fallback
  }
  if (principal === 'STAFF' && !value.startsWith('/staff')) {
    return fallback
  }
  if (
    value.startsWith('/staff/login') ||
    value.startsWith('/staff/mfa') ||
    value.startsWith('/customer/login') ||
    value.startsWith('/customer/register') ||
    value.startsWith('/customer/verify') ||
    value.startsWith('/customer/forgot-password') ||
    value.startsWith('/customer/reset-password')
  ) {
    return fallback
  }
  return value
}
