import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'loans',
    element: (
      <RequirePermission permission="REPAYMENT_VIEW">
        <PendingModulePage title="Loan servicing" />
      </RequirePermission>
    ),
  },
]

export const customerModuleRoutes: RouteObject[] = [
  {
    path: 'loans',
    element: <PendingModulePage title="Loans" description="Your loan accounts will appear here from the bank API." />,
  }
]
