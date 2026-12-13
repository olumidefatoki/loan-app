import { Outlet, type RouteObject } from 'react-router'
import { RequirePermission } from '../authentication/components/RequirePermission'
import {
  CustomerActivityPage,
  CustomerDashboardPage,
  CustomerDocumentsPage,
  CustomerEditPage,
  CustomerListPage,
  CustomerProfilePage,
  CustomerRegistrationPage,
  CustomerWorkspace,
  IndividualOnboardingPage,
  PartiesPage,
  SmeOnboardingPage,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'customers',
    element: (
      <RequirePermission permission="CUSTOMER_VIEW">
        <Outlet />
      </RequirePermission>
    ),
    children: [
      { index: true, element: <CustomerDashboardPage /> },
      { path: 'directory', element: <CustomerListPage /> },
      { path: 'new', element: <CustomerRegistrationPage /> },
      { path: ':customerId/onboarding/individual', element: <IndividualOnboardingPage /> },
      { path: ':customerId/onboarding/sme', element: <SmeOnboardingPage /> },
      {
        path: ':customerId',
        element: <CustomerWorkspace />,
        children: [
          { index: true, element: <CustomerProfilePage /> },
          { path: 'edit', element: <CustomerEditPage /> },
          { path: 'documents', element: <CustomerDocumentsPage /> },
          { path: 'parties', element: <PartiesPage /> },
          { path: 'activity', element: <CustomerActivityPage /> },
        ],
      },
    ],
  },
]
