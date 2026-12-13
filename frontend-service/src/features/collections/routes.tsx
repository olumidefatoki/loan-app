import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'collections',
    element: (
      <RequirePermission permission="COLLECTION_VIEW">
        <PendingModulePage title="Collections" />
      </RequirePermission>
    ),
  },
]
