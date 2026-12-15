import { Outlet, type RouteObject } from 'react-router'
import { RequireServicingAccess } from './components/RequireServicingAccess'
import {
  AuditPage,
  BalancePage,
  ClosurePage,
  FeesPage,
  LoanDetailsPage,
  LoanListPage,
  LoanWorkspace,
  RecordRepaymentPage,
  RepaymentDetailsPage,
  RepaymentHistoryPage,
  RestructuringPage,
  SchedulePage,
  ServicingDashboardPage,
  SettlementPage,
  StatementPage,
} from './pages'

const accountChildren: RouteObject[] = [
  { index: true, element: <LoanDetailsPage /> },
  { path: 'schedule', element: <SchedulePage /> },
  { path: 'history', element: <RepaymentHistoryPage /> },
  { path: 'balance', element: <BalancePage /> },
  { path: 'fees', element: <FeesPage /> },
  { path: 'repay', element: <RecordRepaymentPage /> },
  { path: 'repayments/:repaymentId', element: <RepaymentDetailsPage /> },
  { path: 'settlement', element: <SettlementPage /> },
  { path: 'closure', element: <ClosurePage /> },
  { path: 'statement', element: <StatementPage /> },
  { path: 'restructuring', element: <RestructuringPage /> },
]

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'loans',
    element: (
      <RequireServicingAccess>
        <Outlet />
      </RequireServicingAccess>
    ),
    children: [
      { index: true, element: <ServicingDashboardPage portal="STAFF" /> },
      { path: 'accounts', element: <LoanListPage portal="STAFF" /> },
      {
        path: ':loanId',
        element: <LoanWorkspace portal="STAFF" />,
        children: [...accountChildren, { path: 'audit', element: <AuditPage /> }],
      },
    ],
  },
]

export const customerModuleRoutes: RouteObject[] = [
  {
    path: 'loans',
    element: <Outlet />,
    children: [
      { index: true, element: <ServicingDashboardPage portal="CUSTOMER" /> },
      { path: 'accounts', element: <LoanListPage portal="CUSTOMER" /> },
      {
        path: ':loanId',
        element: <LoanWorkspace portal="CUSTOMER" />,
        children: accountChildren,
      },
    ],
  },
]
