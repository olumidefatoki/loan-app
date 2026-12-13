import { useEffect, useState } from 'react'

export function useRetryCountdown(retryUntil: number | null): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (retryUntil == null || retryUntil <= Date.now()) {
      return
    }
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [retryUntil])

  if (retryUntil == null) {
    return 0
  }
  return Math.max(0, Math.ceil((retryUntil - now) / 1000))
}
