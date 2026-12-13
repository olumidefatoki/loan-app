import type { ApiSuccess } from '../types/api'
import type {
  AuthTokenResponse,
  ForgotPasswordRequest,
  LoginRequest,
  MessageResponse,
  MfaVerifyRequest,
  RegisterCustomerRequest,
  RegistrationResponse,
  ResetPasswordRequest,
  UserResponse,
  VerifyOtpRequest,
} from '../types/auth'
import { api } from './apiClient'

async function postData<T>(url: string, body: unknown): Promise<T> {
  const response = await api.post<ApiSuccess<T>>(url, body)
  return response.data.data
}

export function loginCustomer(body: LoginRequest): Promise<AuthTokenResponse> {
  return postData<AuthTokenResponse>('/api/v1/auth/login', body)
}

export function loginStaff(body: LoginRequest): Promise<AuthTokenResponse> {
  return postData<AuthTokenResponse>('/api/v1/admin/auth/login', body)
}

export function verifyStaffMfa(body: MfaVerifyRequest): Promise<AuthTokenResponse> {
  return postData<AuthTokenResponse>('/api/v1/admin/auth/mfa/verify', body)
}

export function registerCustomer(body: RegisterCustomerRequest): Promise<RegistrationResponse> {
  return postData<RegistrationResponse>('/api/v1/auth/register', body)
}

export function verifyOtp(body: VerifyOtpRequest): Promise<MessageResponse> {
  return postData<MessageResponse>('/api/v1/auth/verify-otp', body)
}

export function forgotPassword(body: ForgotPasswordRequest): Promise<MessageResponse> {
  return postData<MessageResponse>('/api/v1/auth/forgot-password', body)
}

export function resetPassword(body: ResetPasswordRequest): Promise<MessageResponse> {
  return postData<MessageResponse>('/api/v1/auth/reset-password', body)
}

export async function currentUser(): Promise<UserResponse> {
  const response = await api.get<ApiSuccess<UserResponse>>('/api/v1/auth/me')
  return response.data.data
}

export function logoutCustomer(): Promise<MessageResponse> {
  return postData<MessageResponse>('/api/v1/auth/logout', {})
}

export function logoutStaff(): Promise<MessageResponse> {
  return postData<MessageResponse>('/api/v1/admin/auth/logout', {})
}
