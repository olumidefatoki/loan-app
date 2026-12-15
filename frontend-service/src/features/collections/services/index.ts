export const integrationStatus = 'live' as const

export {
  approveRestructuring,
  assignCase,
  closeCase,
  escalateCase,
  getCase,
  getCollectionsDashboard,
  getCollectionsReport,
  getDelinquencyReport,
  getParReport,
  listCaseAudit,
  listCases,
  listNotifications,
  listRestructuring,
  recordActivity,
  recordRecovery,
  registerPromise,
  rejectRestructuring,
  requestRestructuring,
} from './collectionsApi'
