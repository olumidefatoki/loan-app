export {
  activateScoringModel,
  addAssessmentComment,
  evaluateAssessment,
  getAssessment,
  getAssessmentReport,
  getCreditDashboard,
  getCustomer,
  getCustomerKyc,
  getLoanApplication,
  getScoringModel,
  listAssessmentQueue,
  listCreditRules,
  listScoringModels,
  openAssessment,
  requestBureauCheck,
  ruleWriteBody,
  submitRecommendation,
  updateCreditRule,
} from './creditApi'

export const integrationStatus = 'live' as const
