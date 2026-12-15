import { useState } from 'react'

/** Clock captured when the screen opens, used to compare an offer's stored expiry. */
export function useNow(): Date {
  const [now] = useState(() => new Date())
  return now
}
