import { Outlet, type RouteObject } from 'react-router'
import { RequireOfferAccess } from './components/RequireOfferAccess'
import {
  OfferAcceptancePage,
  OfferAgreementPage,
  OfferCancelPage,
  OfferConfirmationPage,
  OfferDashboardPage,
  OfferDetailsPage,
  OfferExpiryPage,
  OfferFeesPage,
  OfferGeneratePage,
  OfferHistoryPage,
  OfferListPage,
  OfferSchedulePage,
  OfferSignaturePage,
  OfferSummaryPage,
  OfferWorkspace,
} from './pages'

export const staffModuleRoutes: RouteObject[] = [
  {
    path: 'offers',
    element: (
      <RequireOfferAccess>
        <Outlet />
      </RequireOfferAccess>
    ),
    children: [
      { index: true, element: <OfferDashboardPage portal="STAFF" /> },
      { path: 'list', element: <OfferListPage portal="STAFF" /> },
      { path: 'generate', element: <OfferGeneratePage /> },
      {
        path: ':offerId',
        element: <OfferWorkspace portal="STAFF" />,
        children: [
          { index: true, element: <OfferDetailsPage /> },
          { path: 'summary', element: <OfferSummaryPage /> },
          { path: 'schedule', element: <OfferSchedulePage /> },
          { path: 'fees', element: <OfferFeesPage /> },
          { path: 'agreement', element: <OfferAgreementPage /> },
          { path: 'signature', element: <OfferSignaturePage /> },
          { path: 'expiry', element: <OfferExpiryPage /> },
          { path: 'history', element: <OfferHistoryPage /> },
          { path: 'cancel', element: <OfferCancelPage /> },
        ],
      },
    ],
  },
]

export const customerModuleRoutes: RouteObject[] = [
  {
    path: 'offers',
    element: <Outlet />,
    children: [
      { index: true, element: <OfferDashboardPage portal="CUSTOMER" /> },
      { path: 'list', element: <OfferListPage portal="CUSTOMER" /> },
      {
        path: ':offerId',
        element: <OfferWorkspace portal="CUSTOMER" />,
        children: [
          { index: true, element: <OfferDetailsPage /> },
          { path: 'summary', element: <OfferSummaryPage /> },
          { path: 'schedule', element: <OfferSchedulePage /> },
          { path: 'fees', element: <OfferFeesPage /> },
          { path: 'agreement', element: <OfferAgreementPage /> },
          { path: 'accept', element: <OfferAcceptancePage /> },
          { path: 'signature', element: <OfferSignaturePage /> },
          { path: 'confirmation', element: <OfferConfirmationPage /> },
          { path: 'expiry', element: <OfferExpiryPage /> },
          { path: 'history', element: <OfferHistoryPage /> },
        ],
      },
    ],
  },
]
