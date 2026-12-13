import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'core-banking',
    element: (
      <RequirePermission permission="INTEGRATION_VIEW">
        <PendingModulePage title="Core banking" />
      </RequirePermission>
    ),
  },
]
