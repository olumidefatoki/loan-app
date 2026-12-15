const SECRET_PARTS = ['password', 'secret', 'token', 'bvn', 'nin', 'otp', 'authorization', 'credential', 'apikey', 'mfasecret']

/** Matches the keys the platform refuses to store or return in clear text. */
export function looksSecretKey(key: string | null | undefined): boolean {
  if (key == null || key.trim().length === 0) {
    return true
  }
  const normalized = key.toLowerCase().replace(/[_\-\s]/g, '')
  if (normalized === 'pin') {
    return true
  }
  return SECRET_PARTS.some((part) => normalized.includes(part))
}

export function redactLongNumbers(value: string): string {
  return value.replace(/\d{6,}/g, '[redacted]')
}

export function maskEmail(value: string | null | undefined): string {
  if (value == null || value.trim().length === 0) {
    return 'Not supplied'
  }
  const [local, domain] = value.trim().split('@')
  if (!local || !domain || value.trim().split('@').length !== 2) {
    return 'Hidden'
  }
  return `${local.slice(0, 1)}***@${domain}`
}

export function maskPhone(value: string | null | undefined): string {
  if (value == null || value.trim().length === 0) {
    return 'Not supplied'
  }
  const digits = value.replace(/\D/g, '')
  if (digits.length < 4) {
    return 'Hidden'
  }
  return `••••${digits.slice(-4)}`
}

/** Identity values are shown only when the service already masked them. */
export function maskIdentity(value: string | null | undefined): string {
  if (value == null || value.trim().length === 0) {
    return 'Not supplied'
  }
  if (/\d{6,}/.test(value) && !value.includes('*')) {
    return 'Hidden'
  }
  return redactLongNumbers(value)
}

export function hidesConfigurationValue(key: string, sensitive: boolean, masked: boolean): boolean {
  if (sensitive || masked || looksSecretKey(key)) {
    return true
  }
  const normalized = key.trim().toLowerCase()
  return normalized.startsWith('integration.') || normalized.startsWith('notifications.provider.')
}

export function displayProtectedValue(options: {
  key?: string | null
  value: string | null | undefined
  sensitive?: boolean
  masked?: boolean
}): string {
  const key = options.key ?? ''
  if (options.sensitive || options.masked || (options.key != null && hidesConfigurationValue(key, Boolean(options.sensitive), Boolean(options.masked)))) {
    return 'Hidden'
  }
  if (options.value == null || options.value.trim().length === 0) {
    return 'Not supplied'
  }
  return redactLongNumbers(options.value)
}
