export function labelOf(value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  return value
    .toLowerCase()
    .split('_')
    .map((part) => (part.length > 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ')
}
