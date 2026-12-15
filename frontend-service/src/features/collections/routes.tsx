import { Outlet, type RouteObject } from 'react-router'
import { RequireCollectionsAccess } from './components/RequireCollectionsAccess'
import {
  ActivityLogPage,
  AssignmentPage,
  CaseDetailsPage,
  CaseWorkspace,
  CollectionCasesPage,
  CollectionsDashboardPage,
  ContactHistoryPage,
  EscalationQueuePage,
  OverdueLoansPage,
  PromiseRegistrationPage,
  PromiseTrackingPage,
  ReminderHistoryPage,
  RestructuringApprovalPage,
  RestructuringAssessmentPage,
  RestructuringHistoryPage,
  RestructuringPositionPage,
  RestructuringRequestPage,
  RestructuringSelectPage,
  RestructuringWorkspace,
  RevisedSchedulePage,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'collections',
    element: (
      <RequireCollectionsAccess>
        <Outlet />
      </RequireCollectionsAccess>
    ),
    children: [
      { index: true, element: <CollectionsDashboardPage /> },
      { path: 'overdue', element: <OverdueLoansPage /> },
      { path: 'cases', element: <CollectionCasesPage /> },
      {
        path: 'cases/:caseId',
        element: <CaseWorkspace />,
        children: [
          { index: true, element: <CaseDetailsPage /> },
          { path: 'contacts', element: <ContactHistoryPage /> },
          { path: 'assign', element: <AssignmentPage /> },
          { path: 'promises', element: <PromiseTrackingPage /> },
          { path: 'promises/new', element: <PromiseRegistrationPage /> },
          { path: 'activities', element: <ActivityLogPage /> },
          { path: 'reminders', element: <ReminderHistoryPage /> },
        ],
      },
      { path: 'escalations', element: <EscalationQueuePage /> },
      { path: 'restructuring', element: <RestructuringSelectPage /> },
      {
        path: 'restructuring/:loanId',
        element: <RestructuringWorkspace />,
        children: [
          { index: true, element: <RestructuringPositionPage /> },
          { path: 'request', element: <RestructuringRequestPage /> },
          { path: 'assessment', element: <RestructuringAssessmentPage /> },
          { path: 'approval', element: <RestructuringApprovalPage /> },
          { path: 'schedule', element: <RevisedSchedulePage /> },
          { path: 'history', element: <RestructuringHistoryPage /> },
        ],
      },
    ],
  },
]
