import { Alert, Button, Stack } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router'
import { FactList } from '../../../components/data/FactList'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { useAuth } from '../../authentication/hooks/useAuth'
import { countText, labelOf } from '../../administration/labels'
import { getIntegrationHealth } from '../../administration/services/adminApi'
import { canDisburse, canOperateCoreBanking, canViewCoreBanking, coreHome } from '../access'

export function CoreBankingHomePage() {
  useDocumentTitle('Core banking')
  const { user } = useAuth()
  const view = canViewCoreBanking(user?.permissions)
  const operate = canOperateCoreBanking(user?.permissions)
  const disburse = canDisburse(user?.permissions)
  const health = useQuery({ queryKey: ['integration-health'], queryFn: getIntegrationHealth, enabled: view })

  return (
    <>
      <PageHeader
        title="Core banking"
        description="Health and local instructions come from the core banking adapter. This screen does not invent balances, and it does not retry an uncertain posting."
        breadcrumbs={[{ label: 'Core banking' }]}
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button component={RouterLink} to={`${coreHome()}/transactions`} variant="contained">
              Transactions
            </Button>
            {disburse ? (
              <Button component={RouterLink} to={`${coreHome()}/disburse`} variant="outlined">
                Disburse
              </Button>
            ) : null}
          </Stack>
        }
      />
      <Stack spacing={2}>
        <Alert severity="info">
          Enquiry looks up a posting that is already recorded. It does not submit the instruction again. Loan repayments stay on loan servicing so the same money is not posted from two screens.
          {operate ? '' : ' Enquiry and reconciliation need integration operation or system configuration.'}
        </Alert>
        {view ? null : (
          <Alert severity="info">
            Transaction history needs integration view, report view, or system configuration. Disbursement can still be submitted when your role includes it.
          </Alert>
        )}
        {health.isLoading ? <LoadingState label="Loading core banking health" /> : null}
        {health.isError ? <Alert severity="error">{formErrorMessage(health.error, 'Integration status could not be loaded')}</Alert> : null}
        {health.data ? (
          <FactList
            group="core-health"
            figures={[
              { label: 'Provider', value: health.data.provider ?? 'Not supplied' },
              { label: 'Status', value: labelOf(health.data.status) },
              { label: 'Circuit', value: labelOf(health.data.circuit) },
              {
                label: 'Remote calls enabled',
                value: health.data.remoteCallsEnabled == null ? 'Not supplied' : health.data.remoteCallsEnabled ? 'Yes' : 'No',
              },
              { label: 'Pending', value: countText(health.data.pending) },
              { label: 'Unknown', value: countText(health.data.unknown) },
              { label: 'Reconciliation required', value: countText(health.data.reconciliationRequired) },
              { label: 'Dead letters', value: countText(health.data.deadLetters) },
            ]}
          />
        ) : null}
      </Stack>
    </>
  )
}
