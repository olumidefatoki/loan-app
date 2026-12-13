import { z } from 'zod'
import { emailSchema, passwordSchema, phoneSchema } from './password'

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your email or phone number').max(255, 'Enter your email or phone number'),
  password: z.string().min(1, 'Enter your password').max(128, 'Enter your password'),
})

export const mfaSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Enter the 6 digit authentication code'),
})

export const registerSchema = z
  .object({
    customerType: z.enum(['INDIVIDUAL', 'SME']),
    fullName: z.string().trim().min(1, 'Enter your full name').max(255, 'Enter your full name'),
    email: emailSchema,
    phoneNumber: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
    businessName: z.string().trim().max(255, 'Enter a shorter business name'),
  })
  .superRefine((value, ctx) => {
    if (value.customerType === 'SME' && value.businessName.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['businessName'], message: 'Enter the business name' })
    }
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Passwords do not match' })
    }
    const localPart = value.email.split('@')[0]?.toLowerCase() ?? ''
    if (localPart.length >= 4 && value.password.toLowerCase().includes(localPart)) {
      ctx.addIssue({ code: 'custom', path: ['password'], message: 'Password must not contain the email address' })
    }
    if (value.phoneNumber.length >= 6 && value.password.includes(value.phoneNumber)) {
      ctx.addIssue({ code: 'custom', path: ['password'], message: 'Password must not contain the phone number' })
    }
  })

export const verifyOtpSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your email or phone number').max(255),
  purpose: z.enum(['EMAIL_VERIFICATION', 'PHONE_VERIFICATION']),
  code: z.string().regex(/^\d{6,8}$/, 'Enter the 6 to 8 digit code'),
})

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your email or phone number').max(255),
})

export const resetPasswordSchema = z
  .object({
    identifier: z.string().trim().min(1, 'Enter your email or phone number').max(255),
    code: z.string().regex(/^\d{6,8}$/, 'Enter the 6 to 8 digit code'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .superRefine((value, ctx) => {
    if (value.newPassword !== value.confirmPassword) {
      ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Passwords do not match' })
    }
    const localPart = value.identifier.includes('@') ? (value.identifier.split('@')[0]?.toLowerCase() ?? '') : ''
    if (localPart.length >= 4 && value.newPassword.toLowerCase().includes(localPart)) {
      ctx.addIssue({ code: 'custom', path: ['newPassword'], message: 'Password must not contain the email address' })
    }
    if (value.identifier.startsWith('+') && value.newPassword.includes(value.identifier)) {
      ctx.addIssue({ code: 'custom', path: ['newPassword'], message: 'Password must not contain the phone number' })
    }
  })

export type LoginValues = z.infer<typeof loginSchema>
export type MfaValues = z.infer<typeof mfaSchema>
export type RegisterValues = z.infer<typeof registerSchema>
export type VerifyOtpValues = z.infer<typeof verifyOtpSchema>
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>
