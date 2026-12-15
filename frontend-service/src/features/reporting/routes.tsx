import type { ReactNode } from 'react'
import { Outlet, type RouteObject } from 'react-router'
import { reportScreen } from './access'
import { RequireReportAccess } from './components/RequireReportAccess'
import {
  AuditReportsPage,
  BranchDashboardPage,
  CollectionsReportPage,
  CreditRiskDashboardPage,
  CustomerAnalyticsPage,
  DisbursementDashboardPage,
  ExecutiveDashboardPage,
  ExportCentrePage,
  FinancialReportsPage,
  OriginationDashboardPage,
  PortfolioDashboardPage,
  ProductPerformancePage,
  RepaymentDashboardPage,
  ReportsHomePage,
  StaffDashboardPage,
} from './pages'

function guarded(path: string, element: ReactNode): RouteObject {
  const screen = reportScreen(path)
  return {
    path,
    element: <RequireReportAccess allow={screen?.allow}>{element}</RequireReportAccess>,
  }
}

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'reports',
    element: (
      <RequireReportAccess>
        <Outlet />
      </RequireReportAccess>
    ),
    children: [
      { index: true, element: <ReportsHomePage /> },
      guarded('executive', <ExecutiveDashboardPage />),
      guarded('portfolio', <PortfolioDashboardPage />),
      guarded('origination', <OriginationDashboardPage />),
      guarded('disbursements', <DisbursementDashboardPage />),
      guarded('repayments', <RepaymentDashboardPage />),
      guarded('collections', <CollectionsReportPage />),
      guarded('credit', <CreditRiskDashboardPage />),
      guarded('branches', <BranchDashboardPage />),
      guarded('staff', <StaffDashboardPage />),
      guarded('customers', <CustomerAnalyticsPage />),
      guarded('products', <ProductPerformancePage />),
      guarded('financial', <FinancialReportsPage />),
      guarded('audit', <AuditReportsPage />),
      guarded('exports', <ExportCentrePage />),
    ],
  },
]
