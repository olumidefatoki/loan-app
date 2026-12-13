export {
  addBeneficialOwner,
  addDirector,
  createCustomer,
  downloadCustomerDocument,
  getCustomer,
  getCustomerKyc,
  getScreening,
  listBankAccounts,
  listCustomerAudit,
  listCustomerDocuments,
  runKyc,
  saveIndividualProfile,
  saveSmeProfile,
  searchCustomers,
  updateCustomer,
  uploadCustomerDocument,
  verifyBankAccount,
} from './customerApi'

export const integrationStatus = 'live' as const
