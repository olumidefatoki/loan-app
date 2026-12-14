import { Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { hasPermission } from '../../../utils/permissions'
import { isUuid } from '../../../utils/ids'
import { useAuth } from '../../authentication/hooks/useAuth'
import { GUARANTOR_SECTIONS, SectionNav } from '../components/SectionNav'
import { QueryState } from '../components/QueryState'
import { textOr, yesNo } from '../display'
import { GuarantorWorkspaceContext } from '../hooks/guarantor-context'
import { getGuarantor } from '../services/collateralApi'

export function GuarantorWorkspace() {
  const { guarantorId } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const id = isUuid(guarantorId ?? '') ? guarantorId ?? null : null
  const guarantorQuery = useQuery({
    queryKey: ['guarantor', id],
    queryFn: () => getGuarantor(id ?? ''),
    enabled: id != null,
  })

  if (!id) {
    return <ErrorState title="Guarantor not found" message="The guarantor id is not valid." />
  }

  const guarantor = guarantorQuery.data

  return (
    <QueryState
      isLoading={guarantorQuery.isLoading}
      error={guarantorQuery.error}
      onRetry={() => void guarantorQuery.refetch()}
      loadingLabel="Loading the guarantor"
    >
      {guarantor ? (
        <GuarantorWorkspaceContext.Provider
          value={{
            guarantorId: id,
            guarantor,
            canManage: hasPermission(user?.permissions, 'GUARANTOR_MANAGE'),
            canVerify: hasPermission(user?.permissions, 'GUARANTOR_VERIFY'),
            refresh: () => {
              void queryClient.invalidateQueries({ queryKey: ['guarantor', id] })
            },
          }}
        >
          <Stack spacing={1}>
            <PageHeader
              title={textOr(guarantor.fullName, 'Guarantor')}
              description={`${textOr(guarantor.reference, 'No reference')} · Consent ${yesNo(guarantor.consentRecorded).toLowerCase()}`}
              breadcrumbs={[{ label: 'Collateral', to: '/staff/collateral' }, { label: textOr(guarantor.reference, 'Guarantor') }]}
            />
            <SectionNav label="Guarantor sections" base={`/staff/collateral/guarantors/${id}`} sections={GUARANTOR_SECTIONS} />
            <Outlet />
          </Stack>
        </GuarantorWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
