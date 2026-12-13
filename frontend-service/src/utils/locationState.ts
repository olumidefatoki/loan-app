export function readStateString(state: unknown, key: string): string | null {
  if (typeof state !== 'object' || state === null || !(key in state)) {
    return null
  }
  const value = (state as Record<string, unknown>)[key]
  return typeof value === 'string' && value.length > 0 ? value : null
}
