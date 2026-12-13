import { describe, expect, it } from 'vitest'
import { safeReturnPath } from './redirect'

describe('safeReturnPath', () => {
  it('keeps a same-app staff path', () => {
    expect(safeReturnPath('/staff/customers', 'STAFF')).toBe('/staff/customers')
  })

  it('rejects external and cross-portal paths', () => {
    expect(safeReturnPath('https://evil.example', 'STAFF')).toBe('/staff')
    expect(safeReturnPath('//evil.example', 'STAFF')).toBe('/staff')
    expect(safeReturnPath('/customer', 'STAFF')).toBe('/staff')
    expect(safeReturnPath('/staff/login', 'STAFF')).toBe('/staff')
  })
})
