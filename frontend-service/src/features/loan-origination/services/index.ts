export {
  createApplication,
  getApplicationHistory,
  getApplicationSummary,
  getLoanApplication,
  getMyCustomer,
  listApplicationDocuments,
  listApplications,
  listMyApplications,
  requestAdditionalInformation,
  submitApplication,
  updateApplication,
  uploadApplicationDocument,
  withdrawApplication,
} from './applicationApi'

export { listProductsForNewApplications } from '../../loan-products/services'

export const integrationStatus = 'live' as const
