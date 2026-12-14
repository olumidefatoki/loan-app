import { Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { hasPermission } from '../../../utils/permissions'
import { isUuid } from '../../../utils/ids'
import { useAuth } from '../../authentication/hooks/useAuth'
import { COLLATERAL_SECTIONS, SectionNav } from '../components/SectionNav'
import { QueryState } from '../components/QueryState'
import { textOr } from '../display'
import { labelOf } from '../labels'
import { CollateralWorkspaceContext } from '../hooks/collateral-context'
import { getCollateral } from '../services/collateralApi'

export function CollateralWorkspace() {
  const { collateralId } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const id = isUuid(collateralId ?? '') ? collateralId ?? null : null
  const detailQuery = useQuery({
    queryKey: ['collateral', id],
    queryFn: () => getCollateral(id ?? ''),
    enabled: id != null,
  })

  if (!id) {
    return <ErrorState title="Collateral not found" message="The collateral id is not valid." />
  }

  const detail = detailQuery.data
  const reference = detail?.collateral.reference

  return (
    <QueryState
      isLoading={detailQuery.isLoading}
      error={detailQuery.error}
      onRetry={() => void detailQuery.refetch()}
      loadingLabel="Loading collateral"
    >
      {detail ? (
        <CollateralWorkspaceContext.Provider
          value={{
            collateralId: id,
            detail,
            canManage: hasPermission(user?.permissions, 'COLLATERAL_MANAGE'),
            canVerify: hasPermission(user?.permissions, 'COLLATERAL_VERIFY'),
            canRelease: hasPermission(user?.permissions, 'COLLATERAL_RELEASE'),
            canViewCustomers: hasPermission(user?.permissions, 'CUSTOMER_VIEW'),
            actorId: user?.id ?? null,
            refresh: () => {
              void queryClient.invalidateQueries({ queryKey: ['collateral', id] })
              void queryClient.invalidateQueries({ queryKey: ['collaterals'] })
            },
          }}
        >
          <Stack spacing={1}>
            <PageHeader
              title={textOr(reference, 'Collateral')}
              description={`${labelOf(detail.collateral.collateralType)} · ${labelOf(detail.collateral.verificationStatus)}`}
              breadcrumbs={[{ label: 'Collateral', to: '/staff/collateral' }, { label: textOr(reference, 'Record') }]}
            />
            <SectionNav label="Collateral sections" base={`/staff/collateral/${id}`} sections={COLLATERAL_SECTIONS} />
            <Outlet />
          </Stack>
        </CollateralWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
