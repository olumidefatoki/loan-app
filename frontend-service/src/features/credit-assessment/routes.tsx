import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'credit',
    element: (
      <RequirePermission permission="CREDIT_ASSESSMENT_VIEW">
        <PendingModulePage title="Credit assessment" />
      </RequirePermission>
    ),
  },
]
