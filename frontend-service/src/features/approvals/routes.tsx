import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'approvals',
    element: (
      <RequirePermission permission="APPROVAL_VIEW">
        <PendingModulePage title="Approvals" />
      </RequirePermission>
    ),
  },
]
