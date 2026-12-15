import { describe, expect, it } from 'vitest'
import { displayProtectedValue, hidesConfigurationValue, looksSecretKey, maskEmail, maskIdentity, maskPhone, redactLongNumbers } from './sensitive'

describe('sensitive display', () => {
  it('masks contact details and unmasked identity numbers', () => {
    expect(maskEmail('ada.okonkwo@example.com')).toBe('a***@example.com')
    expect(maskPhone('+2348012345678')).toBe('••••5678')
    expect(maskIdentity('12345678901')).toBe('Hidden')
    expect(maskIdentity('*******8901')).toBe('*******8901')
    expect(redactLongNumbers('Account 12345678901 reviewed')).toBe('Account [redacted] reviewed')
  })

  it('hides configuration secrets and integration values', () => {
    expect(looksSecretKey('core.api_key')).toBe(true)
    expect(looksSecretKey('platform.name')).toBe(false)
    expect(hidesConfigurationValue('integration.core.password', false, false)).toBe(true)
    expect(hidesConfigurationValue('integration.core.url', false, false)).toBe(true)
    expect(hidesConfigurationValue('notifications.provider.sms', false, false)).toBe(true)
    expect(hidesConfigurationValue('platform.name', false, false)).toBe(false)
    expect(displayProtectedValue({ key: 'integration.core.url', value: 'https://secret.example', sensitive: false })).toBe('Hidden')
    expect(displayProtectedValue({ key: 'platform.name', value: 'Lending', sensitive: true, masked: true })).toBe('Hidden')
    expect(displayProtectedValue({ key: 'platform.name', value: 'Lending' })).toBe('Lending')
  })
})
