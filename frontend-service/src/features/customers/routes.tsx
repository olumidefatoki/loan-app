import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'customers',
    element: (
      <RequirePermission permission="CUSTOMER_VIEW">
        <PendingModulePage title="Customers" />
      </RequirePermission>
    ),
  },
]
