import { Outlet, type RouteObject } from 'react-router'
import { RequireComplianceAccess } from './components/RequireComplianceAccess'
import {
  ActivityHistoryPage,
  AmlMonitoringPage,
  CaseDetailsPage,
  CaseEscalationPage,
  CaseResolutionPage,
  CaseWorkspace,
  ComplianceDashboardPage,
  ComplianceReviewPage,
  CustomerRiskPage,
  InvestigationNotesPage,
  PepCasesPage,
  SanctionsCasesPage,
  SuspiciousActivityPage,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'compliance',
    element: (
      <RequireComplianceAccess>
        <Outlet />
      </RequireComplianceAccess>
    ),
    children: [
      { index: true, element: <ComplianceDashboardPage /> },
      { path: 'aml', element: <AmlMonitoringPage /> },
      { path: 'pep', element: <PepCasesPage /> },
      { path: 'sanctions', element: <SanctionsCasesPage /> },
      { path: 'suspicious-activity', element: <SuspiciousActivityPage /> },
      {
        path: 'cases/:caseId',
        element: <CaseWorkspace />,
        children: [
          { index: true, element: <CaseDetailsPage /> },
          { path: 'notes', element: <InvestigationNotesPage /> },
          { path: 'review', element: <ComplianceReviewPage /> },
          { path: 'escalation', element: <CaseEscalationPage /> },
          { path: 'resolution', element: <CaseResolutionPage /> },
          { path: 'risk', element: <CustomerRiskPage /> },
          { path: 'activity', element: <ActivityHistoryPage /> },
        ],
      },
    ],
  },
]
