import { Outlet, type RouteObject } from 'react-router'
import { RequirePermission } from '../authentication/components/RequirePermission'
import {
  ProductApprovalPage,
  ProductCollateralPage,
  ProductCreatePage,
  ProductDashboardPage,
  ProductDetailsPage,
  ProductEditPage,
  ProductEligibilityPage,
  ProductFeesPage,
  ProductInterestPage,
  ProductListPage,
  ProductRepaymentPage,
  ProductVersionPage,
  ProductVersionsPage,
  ProductWorkspace,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'loan-products',
    element: (
      <RequirePermission permission="LOAN_PRODUCT_VIEW">
        <Outlet />
      </RequirePermission>
    ),
    children: [
      { index: true, element: <ProductDashboardPage /> },
      { path: 'catalogue', element: <ProductListPage /> },
      { path: 'new', element: <ProductCreatePage /> },
      {
        path: ':productId',
        element: <ProductWorkspace />,
        children: [
          { index: true, element: <ProductDetailsPage /> },
          { path: 'edit', element: <ProductEditPage /> },
          { path: 'eligibility', element: <ProductEligibilityPage /> },
          { path: 'interest', element: <ProductInterestPage /> },
          { path: 'fees', element: <ProductFeesPage /> },
          { path: 'repayment', element: <ProductRepaymentPage /> },
          { path: 'collateral', element: <ProductCollateralPage /> },
          { path: 'approval', element: <ProductApprovalPage /> },
          { path: 'versions', element: <ProductVersionsPage /> },
          { path: 'versions/:versionId', element: <ProductVersionPage /> },
        ],
      },
    ],
  },
]
