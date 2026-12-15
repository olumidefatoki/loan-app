import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined'
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined'
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined'
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined'
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined'
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined'
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined'
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined'
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined'
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined'
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined'
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined'
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined'
import type { SvgIconProps } from '@mui/material'
import type { ComponentType } from 'react'
import { ADMINISTRATION_ENTRY } from '../features/administration/access'
import { APPROVAL_ACCESS } from '../features/approvals/access'
import { COLLECTIONS_ACCESS } from '../features/collections/access'
import { SERVICING_READ } from '../features/loan-servicing/access'
import { REPORTING_ENTRY } from '../features/reporting/access'
import { hasPermission } from '../utils/permissions'

export type NavItem = {
  id: string
  label: string
  to: string
  permission?: string
  anyPermissions?: readonly string[]
  icon: ComponentType<SvgIconProps>
}

export const staffNav: NavItem[] = [
  { id: 'home', label: 'Home', to: '/staff', icon: DashboardOutlinedIcon },
  { id: 'users', label: 'Users', to: '/staff/users', permission: 'USER_MANAGE', icon: ManageAccountsOutlinedIcon },
  { id: 'roles', label: 'Roles', to: '/staff/roles', permission: 'SYSTEM_CONFIGURE', icon: AdminPanelSettingsOutlinedIcon },
  { id: 'customers', label: 'Customers', to: '/staff/customers', permission: 'CUSTOMER_VIEW', icon: PeopleOutlinedIcon },
  { id: 'kyc', label: 'KYC', to: '/staff/kyc', permission: 'CUSTOMER_VIEW', icon: VerifiedUserOutlinedIcon },
  {
    id: 'loan-products',
    label: 'Loan products',
    to: '/staff/loan-products',
    permission: 'LOAN_PRODUCT_VIEW',
    icon: Inventory2OutlinedIcon,
  },
  {
    id: 'applications',
    label: 'Applications',
    to: '/staff/applications',
    permission: 'LOAN_APPLICATION_VIEW',
    icon: DescriptionOutlinedIcon,
  },
  {
    id: 'credit',
    label: 'Credit',
    to: '/staff/credit',
    anyPermissions: ['CREDIT_ASSESSMENT_VIEW', 'CREDIT_ASSESSMENT_RUN'],
    icon: FactCheckOutlinedIcon,
  },
  {
    id: 'credit-policy',
    label: 'Credit policy',
    to: '/staff/credit/configuration',
    permission: 'CREDIT_POLICY_MANAGE',
    icon: RuleOutlinedIcon,
  },
  {
    id: 'collateral',
    label: 'Collateral',
    to: '/staff/collateral',
    anyPermissions: [
      'COLLATERAL_VIEW',
      'COLLATERAL_MANAGE',
      'COLLATERAL_VERIFY',
      'COLLATERAL_RELEASE',
      'GUARANTOR_VIEW',
      'GUARANTOR_MANAGE',
      'GUARANTOR_VERIFY',
    ],
    icon: ShieldOutlinedIcon,
  },
  { id: 'approvals', label: 'Approvals', to: '/staff/approvals', anyPermissions: APPROVAL_ACCESS, icon: AssignmentTurnedInOutlinedIcon },
  { id: 'offers', label: 'Offers', to: '/staff/offers', anyPermissions: ['LOAN_OFFER_VIEW', 'LOAN_OFFER_MANAGE'], icon: LocalOfferOutlinedIcon },
  {
    id: 'core-banking',
    label: 'Core banking',
    to: '/staff/core-banking',
    anyPermissions: ['INTEGRATION_VIEW', 'INTEGRATION_OPERATE', 'SYSTEM_CONFIGURE', 'REPORT_VIEW', 'LOAN_DISBURSE'],
    icon: AccountBalanceOutlinedIcon,
  },
  {
    id: 'loans',
    label: 'Loan servicing',
    to: '/staff/loans',
    anyPermissions: SERVICING_READ,
    icon: PaymentsOutlinedIcon,
  },
  {
    id: 'collections',
    label: 'Collections',
    to: '/staff/collections',
    anyPermissions: COLLECTIONS_ACCESS,
    icon: AccountBalanceWalletOutlinedIcon,
  },
  { id: 'reports', label: 'Reports', to: '/staff/reports', anyPermissions: REPORTING_ENTRY, icon: AssessmentOutlinedIcon },
  {
    id: 'compliance',
    label: 'Compliance',
    to: '/staff/compliance',
    permission: 'COMPLIANCE_VIEW',
    icon: GavelOutlinedIcon,
  },
  { id: 'audit', label: 'Audit', to: '/staff/audit', permission: 'AUDIT_VIEW', icon: HistoryOutlinedIcon },
  {
    id: 'administration',
    label: 'Administration',
    to: '/staff/administration',
    anyPermissions: ADMINISTRATION_ENTRY,
    icon: SettingsOutlinedIcon,
  },
  {
    id: 'complaints',
    label: 'Complaints',
    to: '/staff/complaints',
    anyPermissions: ['COMPLAINT_VIEW', 'COMPLAINT_MANAGE'],
    icon: ReportProblemOutlinedIcon,
  },
]

export const customerNav: NavItem[] = [
  { id: 'home', label: 'Home', to: '/customer', icon: HomeOutlinedIcon },
  { id: 'applications', label: 'Applications', to: '/customer/applications', icon: DescriptionOutlinedIcon },
  { id: 'loans', label: 'Loans', to: '/customer/loans', icon: PaymentsOutlinedIcon },
  { id: 'offers', label: 'Offers', to: '/customer/offers', icon: LocalOfferOutlinedIcon },
  { id: 'complaints', label: 'Complaints', to: '/customer/complaints', icon: ReportProblemOutlinedIcon },
  { id: 'profile', label: 'Profile', to: '/customer/profile', icon: PersonOutlinedIcon },
]

export function visibleStaffNav(permissions: readonly string[]): NavItem[] {
  return staffNav.filter((item) => {
    if (item.anyPermissions && item.anyPermissions.length > 0) {
      return item.anyPermissions.some((permission) => hasPermission(permissions, permission))
    }
    return !item.permission || hasPermission(permissions, item.permission)
  })
}
