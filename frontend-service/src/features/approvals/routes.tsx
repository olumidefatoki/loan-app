import { Outlet, type RouteObject } from 'react-router'
import { RequireApprovalAccess } from './components/RequireApprovalAccess'
import {
  ApprovalAuditPage,
  ApprovalDashboardPage,
  ApprovalDecisionPage,
  ApprovalDelegationPage,
  ApprovalDetailsPage,
  ApprovalEscalationPage,
  ApprovalHistoryPage,
  ApprovalLevelsPage,
  ApprovalQueuePage,
  ApprovalReferPage,
  ApprovalWorkspace,
  CollateralSummaryPage,
  CreditSummaryPage,
  MatrixConfigurationPage,
  MatrixCreatePage,
  MatrixOverviewPage,
  MatrixWorkspace,
  PendingApprovalsPage,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'approvals',
    element: (
      <RequireApprovalAccess>
        <Outlet />
      </RequireApprovalAccess>
    ),
    children: [
      { index: true, element: <ApprovalDashboardPage /> },
      { path: 'pending', element: <PendingApprovalsPage /> },
      { path: 'queue', element: <ApprovalQueuePage /> },
      {
        path: 'matrices',
        element: (
          <RequireApprovalAccess mode="manage">
            <Outlet />
          </RequireApprovalAccess>
        ),
        children: [
          { index: true, element: <MatrixConfigurationPage /> },
          { path: 'new', element: <MatrixCreatePage /> },
          {
            path: ':matrixId',
            element: <MatrixWorkspace />,
            children: [
              { index: true, element: <MatrixOverviewPage /> },
              { path: 'levels', element: <ApprovalLevelsPage /> },
            ],
          },
        ],
      },
      {
        path: 'delegations',
        element: (
          <RequireApprovalAccess mode="manage">
            <ApprovalDelegationPage />
          </RequireApprovalAccess>
        ),
      },
      {
        path: ':approvalId',
        element: <ApprovalWorkspace />,
        children: [
          { index: true, element: <ApprovalDetailsPage /> },
          { path: 'credit', element: <CreditSummaryPage /> },
          { path: 'collateral', element: <CollateralSummaryPage /> },
          { path: 'history', element: <ApprovalHistoryPage /> },
          { path: 'decision', element: <ApprovalDecisionPage /> },
          { path: 'delegate', element: <ApprovalReferPage /> },
          { path: 'escalation', element: <ApprovalEscalationPage /> },
          { path: 'audit', element: <ApprovalAuditPage /> },
        ],
      },
    ],
  },
]
