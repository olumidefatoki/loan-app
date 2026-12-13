export type PrincipalType = 'STAFF' | 'CUSTOMER'

export type CustomerType = 'INDIVIDUAL' | 'SME'

export type OtpPurpose = 'EMAIL_VERIFICATION' | 'PHONE_VERIFICATION' | 'PASSWORD_RESET'

export type AuthTokenResponse = {
  tokenType?: string | null
  accessToken?: string | null
  refreshToken?: string | null
  expiresIn?: number | null
  sessionId?: string | null
  mfaRequired: boolean
  mfaToken?: string | null
}

export type UserResponse = {
  id: string
  principalType: string
  customerType?: string | null
  fullName?: string | null
  businessName?: string | null
  email?: string | null
  phoneNumber?: string | null
  status: string
  emailVerified: boolean
  phoneVerified: boolean
  mfaEnabled: boolean
  roles: string[]
  permissions: string[]
  branchIds: string[]
  passwordExpiresAt?: string | null
}

export type LoginRequest = {
  identifier: string
  password: string
}

export type MfaVerifyRequest = {
  mfaToken: string
  code: string
}

export type RegisterCustomerRequest = {
  customerType: CustomerType
  fullName: string
  email: string
  phoneNumber: string
  password: string
  businessName?: string
}

export type RegistrationResponse = {
  userId: string
  status: string
  verificationRequired: string[]
}

export type VerifyOtpRequest = {
  identifier: string
  purpose: OtpPurpose
  code: string
}

export type ForgotPasswordRequest = {
  identifier: string
}

export type ResetPasswordRequest = {
  identifier: string
  code: string
  newPassword: string
}

export type MessageResponse = {
  message: string
}
