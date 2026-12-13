import fs from 'node:fs'
import path from 'node:path'

const features = [
  { dir: 'customers', routes: [{ path: 'customers', permission: 'CUSTOMER_VIEW', title: 'Customers' }] },
  { dir: 'kyc', routes: [{ path: 'kyc', permission: 'CUSTOMER_VIEW', title: 'KYC' }] },
  { dir: 'loan-products', routes: [{ path: 'loan-products', permission: 'LOAN_PRODUCT_VIEW', title: 'Loan products' }] },
  {
    dir: 'loan-origination',
    routes: [{ path: 'applications', permission: 'LOAN_APPLICATION_VIEW', title: 'Loan applications' }],
    customer: [{ path: 'applications', title: 'Applications', description: 'Your applications will appear here from the bank API.' }],
  },
  { dir: 'credit-assessment', routes: [{ path: 'credit', permission: 'CREDIT_ASSESSMENT_VIEW', title: 'Credit assessment' }] },
  { dir: 'collateral', routes: [{ path: 'collateral', permission: 'COLLATERAL_VIEW', title: 'Collateral' }] },
  { dir: 'approvals', routes: [{ path: 'approvals', permission: 'APPROVAL_VIEW', title: 'Approvals' }] },
  {
    dir: 'loan-offers',
    routes: [{ path: 'offers', permission: 'LOAN_OFFER_VIEW', title: 'Loan offers' }],
    customer: [{ path: 'offers', title: 'Offers', description: 'Offers issued to you will appear here from the bank API.' }],
  },
  { dir: 'core-banking', routes: [{ path: 'core-banking', permission: 'INTEGRATION_VIEW', title: 'Core banking' }] },
  {
    dir: 'loan-servicing',
    routes: [{ path: 'loans', permission: 'REPAYMENT_VIEW', title: 'Loan servicing' }],
    customer: [{ path: 'loans', title: 'Loans', description: 'Your loan accounts will appear here from the bank API.' }],
  },
  { dir: 'collections', routes: [{ path: 'collections', permission: 'COLLECTION_VIEW', title: 'Collections' }] },
  { dir: 'reporting', routes: [{ path: 'reports', permission: 'REPORT_VIEW', title: 'Reports' }] },
  {
    dir: 'compliance',
    routes: [
      { path: 'compliance', permission: 'COMPLIANCE_VIEW', title: 'Compliance' },
      { path: 'audit', permission: 'AUDIT_VIEW', title: 'Audit' },
      { path: 'complaints', permission: 'COMPLAINT_VIEW', title: 'Complaints' },
    ],
  },
]

function write(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, contents)
}

for (const feature of features) {
  const base = path.join('src', 'features', feature.dir)
  write(path.join(base, 'components', 'index.ts'), 'export {}\n')
  write(path.join(base, 'hooks', 'index.ts'), 'export {}\n')
  write(path.join(base, 'schemas', 'index.ts'), 'export {}\n')
  write(path.join(base, 'types', 'index.ts'), 'export {}\n')
  write(path.join(base, 'pages', 'index.ts'), 'export {}\n')
  write(
    path.join(base, 'services', 'index.ts'),
    '/** Live API integration for this module has not been built. Do not present sample records as bank data. */\nexport const integrationStatus = \'pending\' as const\n',
  )

  const staff = feature.routes
    .map(
      (route) => `  {
    path: '${route.path}',
    element: (
      <RequirePermission permission="${route.permission}">
        <PendingModulePage title="${route.title}" />
      </RequirePermission>
    ),
  }`,
    )
    .join(',\n')

  const customer = feature.customer
    ? `
export const customerModuleRoutes: RouteObject[] = [
${feature.customer
  .map(
    (route) => `  {
    path: '${route.path}',
    element: <PendingModulePage title="${route.title}" description="${route.description}" />,
  }`,
  )
  .join(',\n')}
]
`
    : ''

  write(
    path.join(base, 'routes.tsx'),
    `import type { RouteObject } from 'react-router'
import { PendingModulePage } from '../../components/feedback/PendingModulePage'
import { RequirePermission } from '../authentication/components/RequirePermission'

export const staffModuleRoutes: RouteObject[] = [
${staff},
]
${customer}`,
  )

  write(
    path.join(base, 'index.ts'),
    `export { integrationStatus } from './services'
export { staffModuleRoutes } from './routes'
`,
  )
}
