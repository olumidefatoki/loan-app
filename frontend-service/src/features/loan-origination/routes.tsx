import { Outlet, type RouteObject } from 'react-router'
import { RequirePermission } from '../authentication/components/RequirePermission'
import {
  ApplicationDashboardPage,
  ApplicationDetailsPage,
  ApplicationHistoryPage,
  ApplicationInfoRequestPage,
  ApplicationListPage,
  ApplicationWithdrawPage,
  ApplicationWizardPage,
  ApplicationWorkspace,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'applications',
    element: (
      <RequirePermission permission="LOAN_APPLICATION_VIEW">
        <Outlet />
      </RequirePermission>
    ),
    children: [
      { index: true, element: <ApplicationDashboardPage portal="STAFF" /> },
      { path: 'list', element: <ApplicationListPage portal="STAFF" /> },
      {
        path: 'new',
        element: (
          <RequirePermission permission="LOAN_APPLICATION_CREATE">
            <ApplicationWizardPage portal="STAFF" />
          </RequirePermission>
        ),
      },
      {
        path: ':applicationId',
        element: <ApplicationWorkspace portal="STAFF" />,
        children: [
          { index: true, element: <ApplicationDetailsPage /> },
          { path: 'history', element: <ApplicationHistoryPage /> },
          { path: 'information-request', element: <ApplicationInfoRequestPage /> },
          {
            path: 'edit',
            element: (
              <RequirePermission permission="LOAN_APPLICATION_CREATE">
                <ApplicationWizardPage portal="STAFF" />
              </RequirePermission>
            ),
          },
        ],
      },
    ],
  },
]

export const customerModuleRoutes: RouteObject[] = [
  {
    path: 'applications',
    element: <Outlet />,
    children: [
      { index: true, element: <ApplicationDashboardPage portal="CUSTOMER" /> },
      { path: 'list', element: <ApplicationListPage portal="CUSTOMER" /> },
      { path: 'new', element: <ApplicationWizardPage portal="CUSTOMER" /> },
      {
        path: ':applicationId',
        element: <ApplicationWorkspace portal="CUSTOMER" />,
        children: [
          { index: true, element: <ApplicationDetailsPage /> },
          { path: 'history', element: <ApplicationHistoryPage /> },
          { path: 'information-request', element: <ApplicationInfoRequestPage /> },
          { path: 'withdraw', element: <ApplicationWithdrawPage /> },
          { path: 'edit', element: <ApplicationWizardPage portal="CUSTOMER" /> },
        ],
      },
    ],
  },
]
