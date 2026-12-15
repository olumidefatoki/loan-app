import { Outlet, type RouteObject } from 'react-router'
import { RequireComplaintAccess } from './components/RequireComplaintAccess'
import { ComplaintDetailPage, ComplaintListPage, SubmitComplaintPage } from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'complaints',
    element: (
      <RequireComplaintAccess>
        <Outlet />
      </RequireComplaintAccess>
    ),
    children: [
      { index: true, element: <ComplaintListPage portal="STAFF" /> },
      { path: ':complaintId', element: <ComplaintDetailPage portal="STAFF" /> },
    ],
  },
]

export const customerModuleRoutes: RouteObject[] = [
  {
    path: 'complaints',
    children: [
      { index: true, element: <ComplaintListPage portal="CUSTOMER" /> },
      { path: 'new', element: <SubmitComplaintPage /> },
      { path: ':complaintId', element: <ComplaintDetailPage portal="CUSTOMER" /> },
    ],
  },
]
