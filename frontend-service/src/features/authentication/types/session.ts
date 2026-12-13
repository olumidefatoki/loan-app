import type {
  LoginRequest,
  MfaVerifyRequest,
  RegisterCustomerRequest,
  RegistrationResponse,
  ResetPasswordRequest,
  UserResponse,
  VerifyOtpRequest,
} from '../../../types/auth'

export type AuthStatus = 'unknown' | 'anonymous' | 'authenticated'

export type StaffLoginResult = { status: 'authenticated' } | { status: 'mfa'; mfaToken: string }

export type AuthContextValue = {
  status: AuthStatus
  user: UserResponse | null
  loginStaff: (input: LoginRequest) => Promise<StaffLoginResult>
  verifyStaffMfa: (input: MfaVerifyRequest) => Promise<void>
  loginCustomer: (input: LoginRequest) => Promise<void>
  registerCustomer: (input: RegisterCustomerRequest) => Promise<RegistrationResponse>
  verifyOtp: (input: VerifyOtpRequest) => Promise<string>
  forgotPassword: (identifier: string) => Promise<string>
  resetPassword: (input: ResetPasswordRequest) => Promise<string>
  logout: () => Promise<void>
  discardLocalSession: () => void
}
