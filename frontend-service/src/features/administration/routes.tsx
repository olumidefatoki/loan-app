import { Navigate, Outlet, type RouteObject } from 'react-router'
import { RequireAdministrationAccess } from './components/RequireAdministrationAccess'
import { ActivityMonitorPage } from './pages/ActivityMonitorPage'
import { AdministrationHomePage } from './pages/AdministrationHomePage'
import { BranchesPage } from './pages/BranchesPage'
import { ConfigurationPage } from './pages/ConfigurationPage'
import { DepartmentsPage } from './pages/DepartmentsPage'
import { IntegrationsPage } from './pages/IntegrationsPage'
import { ReferenceDataPage } from './pages/ReferenceDataPage'
import { TemplatesPage } from './pages/TemplatesPage'
import { WorkflowPage } from './pages/WorkflowPage'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'administration',
    element: (
      <RequireAdministrationAccess>
        <Outlet />
      </RequireAdministrationAccess>
    ),
    children: [
      { index: true, element: <AdministrationHomePage /> },
      { path: 'configuration', element: <ConfigurationPage /> },
      { path: 'branches', element: <BranchesPage /> },
      { path: 'departments', element: <DepartmentsPage /> },
      { path: 'roles', element: <Navigate to="/staff/roles" replace /> },
      { path: 'permissions', element: <Navigate to="/staff/permissions" replace /> },
      { path: 'workflow', element: <WorkflowPage /> },
      { path: 'notification-templates', element: <TemplatesPage /> },
      { path: 'reference-data', element: <ReferenceDataPage /> },
      { path: 'integrations', element: <IntegrationsPage /> },
      { path: 'activity', element: <ActivityMonitorPage /> },
    ],
  },
]
