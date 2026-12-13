export {
  currentUser,
  forgotPassword,
  loginCustomer,
  loginStaff,
  logoutCustomer,
  logoutStaff,
  registerCustomer,
  resetPassword,
  verifyOtp,
  verifyStaffMfa,
} from '../../../services/authService'

export const integrationStatus = 'live' as const
