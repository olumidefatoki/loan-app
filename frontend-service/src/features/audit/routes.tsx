import { Outlet, type RouteObject } from 'react-router'
import { RequireAuditAccess } from './components/RequireAuditAccess'
import {
  ApprovalHistoryPage,
  AuditDashboardPage,
  AuditEventPage,
  AuditEventsPage,
  ConfigurationHistoryPage,
  FinancialHistoryPage,
  UserActivityPage,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'audit',
    element: (
      <RequireAuditAccess>
        <Outlet />
      </RequireAuditAccess>
    ),
    children: [
      { index: true, element: <AuditDashboardPage /> },
      { path: 'events', element: <AuditEventsPage /> },
      { path: 'events/:eventId', element: <AuditEventPage /> },
      { path: 'users', element: <UserActivityPage /> },
      { path: 'financial', element: <FinancialHistoryPage /> },
      { path: 'approvals', element: <ApprovalHistoryPage /> },
      { path: 'configuration', element: <ConfigurationHistoryPage /> },
    ],
  },
]
