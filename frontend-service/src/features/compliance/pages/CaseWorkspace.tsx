import { Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { ApiRequestError } from '../../../services/apiError'
import { isUuid } from '../../../utils/ids'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canDecideCompliance, canManageCompliance, canViewCustomer } from '../access'
import { CaseNav } from '../components/CaseNav'
import { QueryState } from '../components/QueryState'
import { ComplianceWorkspaceContext } from '../hooks/case-context'
import { isOpenComplianceCase } from '../rules'
import { getCase } from '../services/complianceApi'

export function CaseWorkspace() {
  const { caseId } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const id = caseId && isUuid(caseId) ? caseId : null
  const caseQuery = useQuery({
    queryKey: ['compliance-case', id],
    queryFn: () => getCase(id ?? ''),
    enabled: id != null,
  })

  if (!id) {
    return <ErrorState title="Compliance case not found" message="The compliance case id is not valid." />
  }

  const denied = caseQuery.error instanceof ApiRequestError && (caseQuery.error.status === 403 || caseQuery.error.status === 404)

  return (
    <QueryState
      isLoading={caseQuery.isLoading}
      error={caseQuery.error}
      onRetry={() => void caseQuery.refetch()}
      loadingLabel="Loading the compliance case"
      title={denied ? 'You cannot open this compliance case' : 'The compliance case could not be loaded'}
    >
      {caseQuery.data ? (
        <ComplianceWorkspaceContext.Provider
          value={{
            caseId: id,
            detail: caseQuery.data,
            canManage: canManageCompliance(user?.permissions),
            canDecide: canDecideCompliance(user?.permissions),
            canViewCustomer: canViewCustomer(user?.permissions),
            open: isOpenComplianceCase(caseQuery.data.complianceCase.status),
            actorId: user?.id ?? null,
            refresh: () => {
              void queryClient.invalidateQueries({ queryKey: ['compliance-case', id] })
              void queryClient.invalidateQueries({ queryKey: ['compliance-cases'] })
              void queryClient.invalidateQueries({ queryKey: ['compliance-alerts'] })
            },
          }}
        >
          <Stack spacing={2}>
            <CaseNav />
            <Outlet />
          </Stack>
        </ComplianceWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
