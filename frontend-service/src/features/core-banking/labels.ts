import { formatMoney } from '../../utils/money'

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

export function moneyText(amount: string | null | undefined, currency: string | null | undefined): string {
  if (amount == null || amount.trim().length === 0) {
    return 'Not supplied'
  }
  if (!currency || !/^[A-Z]{3}$/.test(currency)) {
    return amount
  }
  return formatMoney(amount, currency)
}
