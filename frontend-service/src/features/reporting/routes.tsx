import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'reports',
    element: (
      <RequirePermission permission="REPORT_VIEW">
        <PendingModulePage title="Reports" />
      </RequirePermission>
    ),
  },
]
