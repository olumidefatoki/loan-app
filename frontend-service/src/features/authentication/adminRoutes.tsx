import type { RouteObject } from 'react-router'
import { RequirePermission } from './components/RequirePermission'
import { CreateStaffPage } from './pages/CreateStaffPage'
import { EditRolePage } from './pages/EditRolePage'
import { EditUserPage } from './pages/EditUserPage'
import { PermissionsPage } from './pages/PermissionsPage'
import { RolesPage } from './pages/RolesPage'
import { UserSessionsPage } from './pages/UserSessionsPage'
import { UsersPage } from './pages/UsersPage'

export const staffAccessRoutes: RouteObject[] = [
  {
    path: 'users',
    element: (
      <RequirePermission permission="USER_MANAGE">
        <UsersPage />
      </RequirePermission>
    ),
  },
  {
    path: 'users/new',
    element: (
      <RequirePermission permission="USER_MANAGE">
        <CreateStaffPage />
      </RequirePermission>
    ),
  },
  {
    path: 'users/:userId/sessions',
    element: (
      <RequirePermission permission="USER_MANAGE">
        <UserSessionsPage />
      </RequirePermission>
    ),
  },
  {
    path: 'users/:userId',
    element: (
      <RequirePermission permission="USER_MANAGE">
        <EditUserPage />
      </RequirePermission>
    ),
  },
  {
    path: 'roles',
    element: (
      <RequirePermission permission="SYSTEM_CONFIGURE">
        <RolesPage />
      </RequirePermission>
    ),
  },
  {
    path: 'roles/:roleId',
    element: (
      <RequirePermission permission="SYSTEM_CONFIGURE">
        <EditRolePage />
      </RequirePermission>
    ),
  },
  {
    path: 'permissions',
    element: (
      <RequirePermission permission="SYSTEM_CONFIGURE">
        <PermissionsPage />
      </RequirePermission>
    ),
  },
]
