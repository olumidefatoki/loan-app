const ACRONYMS = new Set(['AML', 'PEP', 'SMS', 'KYC'])

export function labelOf(value: string | null | undefined): string {
  if (!value) {
    return 'Not supplied'
  }
  if (ACRONYMS.has(value)) {
    return value
  }
  return value
    .toLowerCase()
    .split('_')
    .map((part) => (part.length > 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ')
}
