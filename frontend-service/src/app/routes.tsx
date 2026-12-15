import { useRoutes, type RouteObject } from 'react-router'
import { staffAccessRoutes } from '../features/authentication/adminRoutes'
import { GuestOnly } from '../features/authentication/components/GuestOnly'
import { RequireAuth } from '../features/authentication/components/RequireAuth'
import { SessionEndRedirect } from '../features/authentication/components/SessionEndRedirect'
import { ChangePasswordPage } from '../features/authentication/pages/ChangePasswordPage'
import { CustomerLoginPage } from '../features/authentication/pages/CustomerLoginPage'
import { ForgotPasswordPage } from '../features/authentication/pages/ForgotPasswordPage'
import { ProfilePage } from '../features/authentication/pages/ProfilePage'
import { RegisterCustomerPage } from '../features/authentication/pages/RegisterCustomerPage'
import { ResetPasswordPage } from '../features/authentication/pages/ResetPasswordPage'
import { SessionExpiredPage } from '../features/authentication/pages/SessionExpiredPage'
import { StaffLoginPage } from '../features/authentication/pages/StaffLoginPage'
import { StaffMfaPage } from '../features/authentication/pages/StaffMfaPage'
import { VerifyOtpPage } from '../features/authentication/pages/VerifyOtpPage'
import { staffModuleRoutes as administrationRoutes } from '../features/administration/routes'
import { staffModuleRoutes as approvalRoutes } from '../features/approvals/routes'
import { staffModuleRoutes as auditRoutes } from '../features/audit/routes'
import { staffModuleRoutes as collateralRoutes } from '../features/collateral/routes'
import { staffModuleRoutes as collectionsRoutes } from '../features/collections/routes'
import { staffModuleRoutes as complianceRoutes } from '../features/compliance/routes'
import { staffModuleRoutes as coreBankingRoutes } from '../features/core-banking/routes'
import { staffModuleRoutes as creditRoutes } from '../features/credit-assessment/routes'
import { staffModuleRoutes as customerRoutes } from '../features/customers/routes'
import { staffModuleRoutes as kycRoutes } from '../features/kyc/routes'
import { customerModuleRoutes as customerOfferRoutes, staffModuleRoutes as offerRoutes } from '../features/loan-offers/routes'
import { customerModuleRoutes as customerApplicationRoutes, staffModuleRoutes as applicationRoutes } from '../features/loan-origination/routes'
import { staffModuleRoutes as productRoutes } from '../features/loan-products/routes'
import { customerModuleRoutes as customerLoanRoutes, staffModuleRoutes as servicingRoutes } from '../features/loan-servicing/routes'
import { staffModuleRoutes as reportRoutes } from '../features/reporting/routes'
import { AuthLayout } from '../layouts/AuthLayout'
import { CustomerLayout } from '../layouts/CustomerLayout'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { CustomerHomePage } from './pages/CustomerHomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PortalChoicePage } from './pages/PortalChoicePage'
import { StaffHomePage } from './pages/StaffHomePage'

const appRoutes: RouteObject[] = [
  {
    element: <AuthLayout />,
    children: [
      { path: '/', element: <PortalChoicePage /> },
      { path: '/session-expired', element: <SessionExpiredPage /> },
      { path: '/staff/forgot-password', element: <ForgotPasswordPage portal="STAFF" /> },
      { path: '/staff/reset-password', element: <ResetPasswordPage portal="STAFF" /> },
      {
        element: <GuestOnly principal="STAFF" />,
        children: [
          { path: '/staff/login', element: <StaffLoginPage /> },
          { path: '/staff/mfa', element: <StaffMfaPage /> },
        ],
      },
      {
        element: <GuestOnly principal="CUSTOMER" />,
        children: [
          { path: '/customer/login', element: <CustomerLoginPage /> },
          { path: '/customer/register', element: <RegisterCustomerPage /> },
          { path: '/customer/verify', element: <VerifyOtpPage /> },
          { path: '/customer/forgot-password', element: <ForgotPasswordPage /> },
          { path: '/customer/reset-password', element: <ResetPasswordPage /> },
        ],
      },
    ],
  },
  {
    element: <RequireAuth principal="STAFF" />,
    children: [
      {
        path: '/staff',
        element: <DashboardLayout />,
        children: [
          { index: true, element: <StaffHomePage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'change-password', element: <ChangePasswordPage portal="STAFF" /> },
          ...staffAccessRoutes,
          ...customerRoutes,
          ...kycRoutes,
          ...productRoutes,
          ...applicationRoutes,
          ...creditRoutes,
          ...collateralRoutes,
          ...approvalRoutes,
          ...offerRoutes,
          ...coreBankingRoutes,
          ...servicingRoutes,
          ...collectionsRoutes,
          ...reportRoutes,
          ...complianceRoutes,
          ...auditRoutes,
          ...administrationRoutes,
        ],
      },
    ],
  },
  {
    element: <RequireAuth principal="CUSTOMER" />,
    children: [
      {
        path: '/customer',
        element: <CustomerLayout />,
        children: [
          { index: true, element: <CustomerHomePage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'change-password', element: <ChangePasswordPage portal="CUSTOMER" /> },
          ...customerApplicationRoutes,
          ...customerLoanRoutes,
          ...customerOfferRoutes,
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]

export function AppRoutes() {
  return (
    <>
      <SessionEndRedirect />
      {useRoutes(appRoutes)}
    </>
  )
}
