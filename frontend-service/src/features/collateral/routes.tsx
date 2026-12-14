import { Outlet, type RouteObject } from 'react-router'
import { RequireCollateralAccess } from './components/RequireCollateralAccess'
import {
  CollateralAllocationPage,
  CollateralDashboardPage,
  CollateralDetailsPage,
  CollateralDocumentsPage,
  CollateralHistoryPage,
  CollateralListPage,
  CollateralRegisterPage,
  CollateralReleasePage,
  CollateralValuationPage,
  CollateralVerificationPage,
  CollateralWorkspace,
  GuarantorConsentPage,
  GuarantorDetailsPage,
  GuarantorDocumentsPage,
  GuarantorHistoryPage,
  GuarantorRegisterPage,
  GuarantorVerificationPage,
  GuarantorWorkspace,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'collateral',
    element: (
      <RequireCollateralAccess>
        <Outlet />
      </RequireCollateralAccess>
    ),
    children: [
      { index: true, element: <CollateralDashboardPage /> },
      { path: 'list', element: <CollateralListPage /> },
      { path: 'register', element: <CollateralRegisterPage /> },
      { path: 'guarantors/register', element: <GuarantorRegisterPage /> },
      {
        path: 'guarantors/:guarantorId',
        element: <GuarantorWorkspace />,
        children: [
          { index: true, element: <GuarantorDetailsPage /> },
          { path: 'verification', element: <GuarantorVerificationPage /> },
          { path: 'consent', element: <GuarantorConsentPage /> },
          { path: 'documents', element: <GuarantorDocumentsPage /> },
          { path: 'history', element: <GuarantorHistoryPage /> },
        ],
      },
      {
        path: ':collateralId',
        element: <CollateralWorkspace />,
        children: [
          { index: true, element: <CollateralDetailsPage /> },
          { path: 'valuation', element: <CollateralValuationPage /> },
          { path: 'verification', element: <CollateralVerificationPage /> },
          { path: 'documents', element: <CollateralDocumentsPage /> },
          { path: 'allocation', element: <CollateralAllocationPage /> },
          { path: 'release', element: <CollateralReleasePage /> },
          { path: 'history', element: <CollateralHistoryPage /> },
        ],
      },
    ],
  },
]
