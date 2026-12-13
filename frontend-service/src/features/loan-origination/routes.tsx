import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'applications',
    element: (
      <RequirePermission permission="LOAN_APPLICATION_VIEW">
        <PendingModulePage title="Loan applications" />
      </RequirePermission>
    ),
  },
]

export const customerModuleRoutes: RouteObject[] = [
  {
    path: 'applications',
    element: <PendingModulePage title="Applications" description="Your applications will appear here from the bank API." />,
  }
]
