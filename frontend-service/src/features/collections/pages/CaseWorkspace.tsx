import { Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { ApiRequestError } from '../../../services/apiError'
import { formErrorMessage } from '../../../utils/forms'
import { isUuid } from '../../../utils/ids'
import { useAuth } from '../../authentication/hooks/useAuth'
import { getLoanAccount, getServicingCustomer } from '../../loan-servicing/services/servicingApi'
import { canAuditCollections, canManageCollections, canViewCases } from '../access'
import { CaseNav } from '../components/CaseNav'
import { QueryState } from '../components/QueryState'
import { CaseWorkspaceContext } from '../hooks/case-context'
import { getCase } from '../services/collectionsApi'
import { isClosedCase } from '../workflow'

export function CaseWorkspace() {
  const { caseId } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const id = caseId && isUuid(caseId) ? caseId : null
  const allowed = canViewCases(user?.permissions)
  const caseQuery = useQuery({
    queryKey: ['collection-case', id],
    queryFn: () => getCase(id ?? ''),
    enabled: id != null && allowed,
  })
  const loanId = caseQuery.data?.collectionCase.loanAccountId
  const customerId = caseQuery.data?.collectionCase.customerId
  const loanQuery = useQuery({
    queryKey: ['loan-account', loanId],
    queryFn: () => getLoanAccount(loanId ?? ''),
    enabled: Boolean(loanId),
  })
  const customerQuery = useQuery({
    queryKey: ['loan-customer', 'STAFF', customerId],
    queryFn: () => getServicingCustomer(customerId ?? ''),
    enabled: Boolean(customerId),
  })

  if (!allowed) {
    return (
      <ErrorState
        title="You do not have access"
        message="Your role does not include collection cases. The bank API still decides which cases you can open."
      />
    )
  }
  if (!id) {
    return <ErrorState title="Collection case not found" message="The collection case id is not valid." />
  }

  const denied = caseQuery.error instanceof ApiRequestError && (caseQuery.error.status === 403 || caseQuery.error.status === 404)
  const detail = caseQuery.data

  return (
    <QueryState
      isLoading={caseQuery.isLoading}
      error={caseQuery.error}
      onRetry={() => void caseQuery.refetch()}
      loadingLabel="Loading the collection case"
      title={denied ? 'You cannot open this collection case' : 'The collection case could not be loaded'}
    >
      {detail ? (
        <CaseWorkspaceContext.Provider
          value={{
            caseId: id,
            detail,
            loan: loanQuery.data ?? null,
            loanLoading: loanQuery.isLoading,
            loanError: loanQuery.error ? formErrorMessage(loanQuery.error, 'The loan account could not be loaded.') : null,
            customer: customerQuery.data ?? null,
            customerLoading: customerQuery.isLoading,
            customerError: customerQuery.error ? formErrorMessage(customerQuery.error, 'The customer record could not be loaded.') : null,
            canManage: canManageCollections(user?.permissions),
            canAudit: canAuditCollections(user?.permissions),
            closed: isClosedCase(detail.collectionCase.status),
            refresh: () => {
              void queryClient.invalidateQueries({ queryKey: ['collection-case', id] })
              void queryClient.invalidateQueries({ queryKey: ['collection-cases'] })
              void queryClient.invalidateQueries({ queryKey: ['collections-dashboard'] })
              void queryClient.invalidateQueries({ queryKey: ['collections-report'] })
            },
          }}
        >
          <Stack spacing={2}>
            <CaseNav />
            <Outlet />
          </Stack>
        </CaseWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
