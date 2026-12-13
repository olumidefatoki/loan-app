function readBaseUrl(): string {
  const value = import.meta.env.VITE_API_BASE_URL
  if (typeof value !== 'string') {
    return ''
  }
  return value.trim().replace(/\/$/, '')
}

export const env = {
  apiBaseUrl: readBaseUrl(),
  requestTimeoutMs: 30_000,
}
