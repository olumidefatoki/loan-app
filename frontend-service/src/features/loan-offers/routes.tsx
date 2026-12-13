import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'offers',
    element: (
      <RequirePermission permission="LOAN_OFFER_VIEW">
        <PendingModulePage title="Loan offers" />
      </RequirePermission>
    ),
  },
]

export const customerModuleRoutes: RouteObject[] = [
  {
    path: 'offers',
    element: <PendingModulePage title="Offers" description="Offers issued to you will appear here from the bank API." />,
  }
]
