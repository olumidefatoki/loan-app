const DECIMAL_AMOUNT = /^-?\d+(\.\d+)?$/

function groupThousands(whole: string): string {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function currencyPrefix(currency: string): string {
  try {
    const locale = currency === 'NGN' ? 'en-NG' : undefined
    const parts = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).formatToParts(0)
    const symbol = parts.find((part) => part.type === 'currency')?.value ?? currency
    return /^[A-Z]{3}$/.test(symbol) ? `${symbol} ` : symbol
  } catch {
    return `${currency} `
  }
}

/**
 * Formats a server-supplied decimal string for display.
 * The amount is never converted to a JavaScript number.
 * Naira formatting is used only when the currency code is NGN.
 */
export function formatMoney(amount: string, currency: string): string {
  const trimmed = amount.trim()
  if (!DECIMAL_AMOUNT.test(trimmed)) {
    return trimmed
  }
  const negative = trimmed.startsWith('-')
  const digits = negative ? trimmed.slice(1) : trimmed
  const [whole, fraction = ''] = digits.split('.')
  const grouped = `${groupThousands(whole ?? '0')}${fraction.length > 0 ? `.${fraction}` : ''}`
  const prefix = currencyPrefix(currency)
  return `${negative ? '-' : ''}${prefix}${grouped}`
}
