import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'collateral',
    element: (
      <RequirePermission permission="COLLATERAL_VIEW">
        <PendingModulePage title="Collateral" />
      </RequirePermission>
    ),
  },
]
