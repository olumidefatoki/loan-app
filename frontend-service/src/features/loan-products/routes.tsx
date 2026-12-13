import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'loan-products',
    element: (
      <RequirePermission permission="LOAN_PRODUCT_VIEW">
        <PendingModulePage title="Loan products" />
      </RequirePermission>
    ),
  },
]
