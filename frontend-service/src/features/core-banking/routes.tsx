import { Outlet, type RouteObject } from 'react-router'
import { RequireCoreAccess } from './components/RequireCoreAccess'
import { CoreBankingHomePage, DisbursementPage, TransactionListPage, TransactionPage } from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'core-banking',
    element: (
      <RequireCoreAccess>
        <Outlet />
      </RequireCoreAccess>
    ),
    children: [
      { index: true, element: <CoreBankingHomePage /> },
      { path: 'transactions', element: <TransactionListPage /> },
      { path: 'transactions/:transactionId', element: <TransactionPage /> },
      { path: 'disburse', element: <DisbursementPage /> },
    ],
  },
]
