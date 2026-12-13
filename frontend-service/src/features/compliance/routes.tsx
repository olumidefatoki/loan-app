import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'compliance',
    element: (
      <RequirePermission permission="COMPLIANCE_VIEW">
        <PendingModulePage title="Compliance" />
      </RequirePermission>
    ),
  },
  {
    path: 'audit',
    element: (
      <RequirePermission permission="AUDIT_VIEW">
        <PendingModulePage title="Audit" />
      </RequirePermission>
    ),
  },
  {
    path: 'complaints',
    element: (
      <RequirePermission permission="COMPLAINT_VIEW">
        <PendingModulePage title="Complaints" />
      </RequirePermission>
    ),
  },
]
