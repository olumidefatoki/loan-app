import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { isUuid } from '../../../utils/ids'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import {
  getCustomer,
  getCustomerKyc,
  getScreening,
  listBankAccounts,
  listCustomerAudit,
  listCustomerDocuments,
} from '../services/customerApi'
import { kycGaps, onboardingStage, type OnboardingStage } from '../workflow'

export function useCustomerId(): string | null {
  const { customerId } = useParams()
  return customerId && isUuid(customerId) ? customerId : null
}

export function useInvalidateCustomer() {
  const queryClient = useQueryClient()
  return (customerId: string) => {
    void queryClient.invalidateQueries({ queryKey: ['customer', customerId] })
    void queryClient.invalidateQueries({ queryKey: ['customers'] })
  }
}

type BundleOptions = {
  documents?: boolean
  accounts?: boolean
  screening?: boolean
  audit?: boolean
  auditPage?: number
}

export function useCustomerBundle(options: BundleOptions = {}) {
  const customerId = useCustomerId()
  const { user } = useAuth()
  const canWrite = hasPermission(user?.permissions, 'CUSTOMER_CREATE')
  const canAudit = hasPermission(user?.permissions, 'AUDIT_VIEW')
  const enabled = customerId != null

  const customerQuery = useQuery({
    queryKey: ['customer', customerId],
    queryFn: () => getCustomer(customerId ?? ''),
    enabled,
  })
  const kycQuery = useQuery({
    queryKey: ['customer', customerId, 'kyc'],
    queryFn: () => getCustomerKyc(customerId ?? ''),
    enabled,
  })
  const documentsQuery = useQuery({
    queryKey: ['customer', customerId, 'documents'],
    queryFn: () => listCustomerDocuments(customerId ?? ''),
    enabled: enabled && options.documents === true,
  })
  const accountsQuery = useQuery({
    queryKey: ['customer', customerId, 'accounts'],
    queryFn: () => listBankAccounts(customerId ?? ''),
    enabled: enabled && options.accounts === true,
  })
  const screeningQuery = useQuery({
    queryKey: ['customer', customerId, 'screening'],
    queryFn: () => getScreening(customerId ?? ''),
    enabled: enabled && options.screening === true,
  })
  const auditQuery = useQuery({
    queryKey: ['customer', customerId, 'audit', options.auditPage ?? 0],
    queryFn: () => listCustomerAudit(customerId ?? '', options.auditPage ?? 0),
    enabled: enabled && options.audit === true && canAudit,
  })

  const customer = customerQuery.data
  const documents = documentsQuery.data ?? []
  const kyc = kycQuery.data ?? null
  const stage: OnboardingStage | null = customer ? onboardingStage(customer, kyc) : null
  const gaps = customer && options.documents ? kycGaps(customer, documents) : []

  return {
    customerId,
    canWrite,
    canAudit,
    customerQuery,
    kycQuery,
    documentsQuery,
    accountsQuery,
    screeningQuery,
    auditQuery,
    customer,
    kyc,
    documents,
    stage,
    gaps,
  }
}
