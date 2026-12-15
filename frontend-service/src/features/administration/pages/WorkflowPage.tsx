import { Button, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { textOr } from '../../loan-servicing/display'
import { listApprovalMatrices } from '../../approvals/services/approvalApi'
import { useAuth } from '../../authentication/hooks/useAuth'
import { administrationHome, canManageWorkflow } from '../access'
import { AccessNotice } from '../components/RequireAdministrationAccess'

export function WorkflowPage() {
  useDocumentTitle('Workflow configuration')
  const { user } = useAuth()
  const allowed = canManageWorkflow(user?.permissions)
  const matrices = useQuery({ queryKey: ['approval-matrices'], queryFn: listApprovalMatrices, enabled: allowed })
  if (!allowed) {
    return <AccessNotice message="Workflow configuration needs approval matrix management. The bank still checks that permission." />
  }
  return (
    <>
      <PageHeader
        title="Workflow configuration"
        description="Approval matrices are the workflow. A draft can be edited in approval configuration. Activating a version leaves the previous version readable and does not change approvals already in flight."
        breadcrumbs={[{ label: 'Administration', to: administrationHome() }, { label: 'Workflow' }]}
        actions={
          <Button component={RouterLink} to="/staff/approvals/matrices" variant="contained">
            Open approval matrices
          </Button>
        }
      />
      <Stack spacing={1.5}>
        {matrices.isError ? <Typography>{formErrorMessage(matrices.error, 'The matrices could not be loaded')}</Typography> : null}
        {(matrices.data ?? []).length === 0 && !matrices.isLoading ? <Typography>No approval matrices were returned.</Typography> : null}
        {(matrices.data ?? []).map((matrix) => (
          <Stack key={matrix.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography sx={{ fontWeight: 600 }}>{textOr(matrix.name, textOr(matrix.code))}</Typography>
            {matrix.status ? <StatusChip status={matrix.status} /> : null}
          </Stack>
        ))}
      </Stack>
    </>
  )
}
