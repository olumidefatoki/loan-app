export const integrationStatus = 'live' as const

export {
  getLoanAccount,
  getLoanBalance,
  getLoanSchedule,
  getLoanStatement,
  getMyCustomer,
  getRepayment,
  getServicingCustomer,
  listLoanAccounts,
  listLoanAudit,
  listRestructuring,
  quoteSettlement,
  recordRepayment,
  settleLoan,
} from './servicingApi'
