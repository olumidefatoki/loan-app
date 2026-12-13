import { Outlet, type RouteObject } from 'react-router'
import { RequireCreditAccess } from './components/RequireCreditAccess'
import {
  AnalystDecisionPage,
  AssessmentHistoryPage,
  AssessmentOverviewPage,
  AssessmentQueuePage,
  AssessmentWorkspace,
  BureauResultsPage,
  CreditDashboardPage,
  CustomerCreditProfilePage,
  DebtToIncomePage,
  DscrPage,
  IncomeExpenditurePage,
  RecommendationsPage,
  RiskClassificationPage,
  ScoringConfigurationPage,
  ScoringModelPage,
  ScoringResultsPage,
  SmeFinancialPage,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'credit',
    element: <Outlet />,
    children: [
      {
        element: (
          <RequireCreditAccess mode="review">
            <Outlet />
          </RequireCreditAccess>
        ),
        children: [
          { index: true, element: <CreditDashboardPage /> },
          { path: 'queue', element: <AssessmentQueuePage /> },
          {
            path: 'assessments/:assessmentId',
            element: <AssessmentWorkspace />,
            children: [
              { index: true, element: <AssessmentOverviewPage /> },
              { path: 'profile', element: <CustomerCreditProfilePage /> },
              { path: 'income', element: <IncomeExpenditurePage /> },
              { path: 'dti', element: <DebtToIncomePage /> },
              { path: 'sme', element: <SmeFinancialPage /> },
              { path: 'dscr', element: <DscrPage /> },
              { path: 'bureau', element: <BureauResultsPage /> },
              { path: 'scoring', element: <ScoringResultsPage /> },
              { path: 'risk', element: <RiskClassificationPage /> },
              { path: 'recommendations', element: <RecommendationsPage /> },
              { path: 'history', element: <AssessmentHistoryPage /> },
              { path: 'decision', element: <AnalystDecisionPage /> },
            ],
          },
        ],
      },
      {
        path: 'configuration',
        element: (
          <RequireCreditAccess mode="manage">
            <Outlet />
          </RequireCreditAccess>
        ),
        children: [
          { index: true, element: <ScoringConfigurationPage /> },
          { path: 'models/:modelId', element: <ScoringModelPage /> },
        ],
      },
    ],
  },
]
