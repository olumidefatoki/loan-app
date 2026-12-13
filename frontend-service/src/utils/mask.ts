export function maskValue(value: string, visibleTail = 4): string {
  const trimmed = value.trim()
  if (trimmed.length <= visibleTail) {
    return '•'.repeat(Math.max(trimmed.length, 1))
  }
  const hidden = Math.min(8, trimmed.length - visibleTail)
  return `${'•'.repeat(hidden)}${trimmed.slice(-visibleTail)}`
}

export function maskEmail(email: string): string {
  const at = email.indexOf('@')
  if (at <= 0) {
    return maskValue(email)
  }
  const local = email.slice(0, at)
  const domain = email.slice(at + 1)
  const visible = local.slice(0, 1)
  return `${visible}${'•'.repeat(Math.max(local.length - 1, 3))}@${domain}`
}
