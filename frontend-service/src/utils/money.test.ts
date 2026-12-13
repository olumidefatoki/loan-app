import { describe, expect, it } from 'vitest'
import { formatMoney } from './money'

describe('formatMoney', () => {
  it('formats NGN with the naira symbol and keeps the decimal string', () => {
    const formatted = formatMoney('1234.50', 'NGN')
    expect(formatted).toContain('1,234.50')
    expect(formatted.includes('₦') || formatted.includes('NGN')).toBe(true)
  })

  it('does not use naira formatting for another currency', () => {
    const formatted = formatMoney('10.5', 'USD')
    expect(formatted).toContain('10.5')
    expect(formatted).not.toContain('₦')
  })

  it('keeps integers that cannot be represented safely as floating point', () => {
    expect(formatMoney('9007199254740993', 'NGN')).toContain('9,007,199,254,740,993')
  })

  it('leaves non-decimal text unchanged', () => {
    expect(formatMoney('not-money', 'NGN')).toBe('not-money')
  })
})
