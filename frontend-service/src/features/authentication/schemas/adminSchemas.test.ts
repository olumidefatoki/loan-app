import { describe, expect, it } from 'vitest'
import { createStaffSchema } from './adminSchemas'

const validStaff = {
  fullName: 'Ada Okonkwo',
  email: 'ada.okonkwo@example.com',
  phoneNumber: '+2348012345678',
  password: 'Correct-horse-1',
  confirmPassword: 'Correct-horse-1',
  roleText: 'LOAN_OFFICER',
  selectedRoleCodes: [] as string[],
  branchText: '0f5b6c2a-7d4e-4f1a-9b3c-223344556677',
  primaryBranchId: '',
}

describe('createStaffSchema', () => {
  it('rejects a password that does not meet the bank policy', () => {
    const result = createStaffSchema.safeParse({ ...validStaff, password: 'short', confirmPassword: 'short' })
    expect(result.success).toBe(false)
  })

  it('requires a primary branch when more than one branch is entered', () => {
    const result = createStaffSchema.safeParse({
      ...validStaff,
      branchText: '0f5b6c2a-7d4e-4f1a-9b3c-223344556677 11111111-1111-4111-8111-111111111111',
      primaryBranchId: '',
    })
    expect(result.success).toBe(false)
  })

  it('accepts one branch without a separate primary branch', () => {
    expect(createStaffSchema.safeParse(validStaff).success).toBe(true)
  })
})
