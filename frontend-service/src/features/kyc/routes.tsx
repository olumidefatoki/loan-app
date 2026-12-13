import { Outlet, type RouteObject } from 'react-router'
import { RequirePermission } from '../authentication/components/RequirePermission'
import {
  BankAccountPage,
  BvnStatusPage,
  CacStatusPage,
  KycDashboardPage,
  KycDecisionPage,
  KycReviewPage,
  KycWorkspace,
  NinStatusPage,
  ScreeningPage,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'kyc',
    element: (
      <RequirePermission permission="CUSTOMER_VIEW">
        <Outlet />
      </RequirePermission>
    ),
    children: [
      { index: true, element: <KycDashboardPage /> },
      {
        path: ':customerId',
        element: <KycWorkspace />,
        children: [
          { index: true, element: <KycReviewPage /> },
          { path: 'bvn', element: <BvnStatusPage /> },
          { path: 'nin', element: <NinStatusPage /> },
          { path: 'cac', element: <CacStatusPage /> },
          { path: 'screening', element: <ScreeningPage /> },
          { path: 'accounts', element: <BankAccountPage /> },
          { path: 'decision', element: <KycDecisionPage /> },
        ],
      },
    ],
  },
]
