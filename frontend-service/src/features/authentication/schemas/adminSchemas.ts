import { z } from 'zod'
import { isUuid, parseIdList } from '../../../utils/ids'
import { emailSchema, passwordSchema, phoneSchema } from './password'

const codePattern = /^[A-Z][A-Z0-9_]{1,63}$/

function uuidIssues(values: string[], path: string, ctx: z.RefinementCtx) {
  const invalid = values.filter((value) => !isUuid(value))
  if (invalid.length > 0) {
    ctx.addIssue({ code: 'custom', path: [path], message: 'Enter branch ids as UUIDs' })
  }
}

export const createStaffSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Enter the full name').max(255, 'Enter a shorter name'),
    email: emailSchema,
    phoneNumber: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm the password'),
    roleText: z.string(),
    selectedRoleCodes: z.array(z.string()),
    branchText: z.string(),
    primaryBranchId: z.string(),
  })
  .superRefine((value, ctx) => {
    const roleCodes = value.selectedRoleCodes.length > 0 ? value.selectedRoleCodes : parseIdList(value.roleText)
    if (roleCodes.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['roleText'], message: 'Assign at least one role' })
    }
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Passwords do not match' })
    }
    const localPart = value.email.split('@')[0]?.toLowerCase() ?? ''
    if (localPart.length >= 4 && value.password.toLowerCase().includes(localPart)) {
      ctx.addIssue({ code: 'custom', path: ['password'], message: 'Password must not contain the email address' })
    }
    if (value.password.includes(value.phoneNumber)) {
      ctx.addIssue({ code: 'custom', path: ['password'], message: 'Password must not contain the phone number' })
    }
    const branchIds = parseIdList(value.branchText)
    uuidIssues(branchIds, 'branchText', ctx)
    const primary = value.primaryBranchId.trim()
    if (branchIds.length > 1 && primary.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['primaryBranchId'],
        message: 'Choose a primary branch when more than one branch is assigned',
      })
    }
    if (primary.length > 0 && !branchIds.includes(primary)) {
      ctx.addIssue({
        code: 'custom',
        path: ['primaryBranchId'],
        message: 'The primary branch must be one of the assigned branches',
      })
    }
  })

export const updateUserSchema = z
  .object({
    fullName: z.string().trim().max(255, 'Enter a shorter name'),
    email: z.string().trim().max(255, 'Enter a shorter email address'),
    phoneNumber: z.string().trim(),
    businessName: z.string().trim().max(255, 'Enter a shorter business name'),
    status: z.enum(['ACTIVE', 'DISABLED']),
    branchText: z.string(),
    primaryBranchId: z.string(),
  })
  .superRefine((value, ctx) => {
    if (value.email.length > 0 && !z.email().safeParse(value.email).success) {
      ctx.addIssue({ code: 'custom', path: ['email'], message: 'Enter a valid email address' })
    }
    if (value.phoneNumber.length > 0 && !/^\+[1-9]\d{7,14}$/.test(value.phoneNumber)) {
      ctx.addIssue({ code: 'custom', path: ['phoneNumber'], message: 'Use the international format, for example +2348012345678' })
    }
    const branchIds = parseIdList(value.branchText)
    uuidIssues(branchIds, 'branchText', ctx)
    const primary = value.primaryBranchId.trim()
    if (branchIds.length > 1 && primary.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['primaryBranchId'],
        message: 'Choose a primary branch when more than one branch is assigned',
      })
    }
    if (primary.length > 0 && !branchIds.includes(primary)) {
      ctx.addIssue({
        code: 'custom',
        path: ['primaryBranchId'],
        message: 'The primary branch must be one of the assigned branches',
      })
    }
  })

export const assignRolesSchema = z
  .object({
    roleText: z.string(),
    selectedRoleCodes: z.array(z.string()),
  })
  .superRefine((value, ctx) => {
    const roleCodes = value.selectedRoleCodes.length > 0 ? value.selectedRoleCodes : parseIdList(value.roleText)
    if (roleCodes.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['roleText'], message: 'Assign at least one role' })
    }
  })

export const createRoleSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(codePattern, 'Use uppercase letters, digits, or underscores, starting with a letter'),
  name: z.string().trim().min(1, 'Enter a role name').max(128, 'Enter a shorter role name'),
  description: z.string().trim().max(500, 'Enter a shorter description'),
  requiresMfa: z.boolean(),
  unrestrictedBranches: z.boolean(),
  permissionCodes: z.array(z.string()).min(1, 'Assign at least one permission'),
})

export const updateRoleSchema = z.object({
  name: z.string().trim().min(1, 'Enter a role name').max(128, 'Enter a shorter role name'),
  description: z.string().trim().max(500, 'Enter a shorter description'),
  requiresMfa: z.boolean(),
  unrestrictedBranches: z.boolean(),
  permissionCodes: z.array(z.string()),
})

export const createPermissionSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(codePattern, 'Use uppercase letters, digits, or underscores, starting with a letter'),
  description: z.string().trim().min(1, 'Enter a description').max(500, 'Enter a shorter description'),
})

export function selectedRoleCodes(roleText: string, selectedRoleCodes: string[]): string[] {
  return selectedRoleCodes.length > 0 ? selectedRoleCodes : parseIdList(roleText)
}

export type CreateStaffValues = z.infer<typeof createStaffSchema>
export type UpdateUserValues = z.infer<typeof updateUserSchema>
export type AssignRolesValues = z.infer<typeof assignRolesSchema>
export type CreateRoleValues = z.infer<typeof createRoleSchema>
export type UpdateRoleValues = z.infer<typeof updateRoleSchema>
export type CreatePermissionValues = z.infer<typeof createPermissionSchema>
