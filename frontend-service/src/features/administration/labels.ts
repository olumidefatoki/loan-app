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

export function countText(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) {
    return 'Not supplied'
  }
  return new Intl.NumberFormat('en-NG').format(value)
}
