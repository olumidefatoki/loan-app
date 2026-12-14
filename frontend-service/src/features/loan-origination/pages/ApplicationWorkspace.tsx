import { Stack, Typography } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { isUuid } from '../../../utils/ids'
import { SectionNav } from '../../customers/components/SectionNav'
import { textOr } from '../../loan-products/display'
import { getCustomer } from '../../customers/services'
import { getLoanProduct } from '../../loan-products/services'
import { QueryState } from '../components/QueryState'
import { ApplicationWorkspaceContext } from '../hooks/application-context'
import { getLoanApplication } from '../services'
import type { ApplicationPortal } from '../types'
import { applicationIsEditable, applicationSections } from '../workflow'

type ApplicationWorkspaceProps = {
  portal: ApplicationPortal
}

export function ApplicationWorkspace({ portal }: ApplicationWorkspaceProps) {
  const { applicationId } = useParams()
  const queryClient = useQueryClient()
  const id = applicationId && isUuid(applicationId) ? applicationId : null
  const applicationQuery = useQuery({
    queryKey: ['loan-application', id],
    queryFn: () => getLoanApplication(id ?? ''),
    enabled: id != null,
  })
  const productId = applicationQuery.data?.productId
  const customerId = applicationQuery.data?.customerId
  const productQuery = useQuery({
    queryKey: ['loan-product', productId],
    queryFn: () => getLoanProduct(productId ?? ''),
    enabled: Boolean(productId),
  })
  const customerQuery = useQuery({
    queryKey: ['loan-application-applicant', customerId],
    queryFn: () => getCustomer(customerId ?? ''),
    enabled: Boolean(customerId),
  })

  if (!id) {
    return <ErrorState title="Application not found" message="The application id is not valid." />
  }

  const application = applicationQuery.data
  const editable = application ? applicationIsEditable(application.status, application.correctionOpen) : false

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['loan-application', id] })
    void queryClient.invalidateQueries({ queryKey: ['loan-application-documents', id] })
    void queryClient.invalidateQueries({ queryKey: ['loan-application-history', id] })
    void queryClient.invalidateQueries({ queryKey: ['loan-applications'] })
  }

  return (
    <QueryState
      isLoading={applicationQuery.isLoading}
      error={applicationQuery.error}
      onRetry={() => void applicationQuery.refetch()}
      loadingLabel="Loading the application"
    >
      {application ? (
        <ApplicationWorkspaceContext.Provider
          value={{
            portal,
            application,
            product: productQuery.data ?? null,
            editable,
            refresh,
          }}
        >
          <Stack spacing={1} sx={{ mb: 2 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="h2" component="h1">
                {textOr(application.reference, 'Loan application')}
              </Typography>
              {application.status ? <StatusChip status={application.status} /> : null}
            </Stack>
            <Typography color="text.secondary">
              {customerQuery.data?.displayName ? `${customerQuery.data.displayName} · ` : ''}
              {textOr(application.productName, textOr(application.productCode))} · {textOr(application.customerSegment)}
              {application.correctionOpen ? ' · The bank has asked for more information.' : ''}
            </Typography>
          </Stack>
          <SectionNav label="Application sections" sections={applicationSections(portal, id, editable)} />
          <Outlet />
        </ApplicationWorkspaceContext.Provider>
      ) : null}
    </QueryState>
  )
}
