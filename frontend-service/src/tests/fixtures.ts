import { vi } from 'vitest'
import type { AuthContextValue } from '../features/authentication/types/session'
import type { UserResponse } from '../types/auth'

export function userFixture(overrides: Partial<UserResponse> = {}): UserResponse {
  return {
    id: '6f1c0a3e-1c2b-4d5e-8f90-123456789abc',
    principalType: 'STAFF',
    customerType: null,
    fullName: 'Ada Okonkwo',
    businessName: null,
    email: 'ada.okonkwo@example.com',
    phoneNumber: '+2348012345678',
    status: 'ACTIVE',
    emailVerified: true,
    phoneVerified: true,
    mfaEnabled: true,
    roles: ['LOAN_OFFICER'],
    permissions: ['CUSTOMER_VIEW'],
    branchIds: ['0f5b6c2a-7d4e-4f1a-9b3c-223344556677'],
    passwordExpiresAt: null,
    ...overrides,
  }
}

export function authValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    status: 'anonymous',
    user: null,
    loginStaff: vi.fn(),
    verifyStaffMfa: vi.fn(),
    loginCustomer: vi.fn(),
    registerCustomer: vi.fn(),
    verifyOtp: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    logout: vi.fn(),
    discardLocalSession: vi.fn(),
    ...overrides,
  }
}
