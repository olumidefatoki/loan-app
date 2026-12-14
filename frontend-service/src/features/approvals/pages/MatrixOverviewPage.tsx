import { Alert, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { FactList } from '../components/FactList'
import { formatWhen, moneyText, stageLabel, textOr, yesNo } from '../display'
import { useMatrixWorkspace } from '../hooks/matrix-context'
import { activateApprovalMatrix, deleteApprovalMatrix } from '../services/approvalApi'

export function MatrixOverviewPage() {
  useDocumentTitle('Approval matrix')
  const { matrix, refresh } = useMatrixWorkspace()
  const navigate = useNavigate()
  const [pending, setPending] = useState<'activate' | 'delete' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const hasDraft = (matrix.versions ?? []).some((version) => version.status === 'DRAFT')
  const activateMutation = useMutation({
    mutationFn: () => activateApprovalMatrix(matrix.id),
    onSuccess: () => {
      setPending(null)
      refresh()
    },
  })
  const deleteMutation = useMutation({
    mutationFn: () => deleteApprovalMatrix(matrix.id),
    onSuccess: () => {
      setPending(null)
      refresh()
      void navigate('/staff/approvals/matrices')
    },
  })

  async function confirm() {
    setActionError(null)
    try {
      if (pending === 'activate') {
        await activateMutation.mutateAsync()
      }
      if (pending === 'delete') {
        await deleteMutation.mutateAsync()
      }
    } catch (error) {
      setPending(null)
      setActionError(formErrorMessage(error, 'The matrix could not be updated'))
    }
  }

  return (
    <>
      <PageHeader
        title={textOr(matrix.name, 'Approval matrix')}
        description="Published versions stay readable. Open approvals keep the version they were opened against."
        breadcrumbs={[
          { label: 'Approvals', to: '/staff/approvals' },
          { label: 'Approval matrix', to: '/staff/approvals/matrices' },
          { label: textOr(matrix.code, 'Matrix') },
        ]}
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button component={RouterLink} to={`/staff/approvals/matrices/${matrix.id}/levels`} variant="contained">
              Edit levels
            </Button>
            {hasDraft ? (
              <Button variant="outlined" onClick={() => setPending('activate')}>
                Activate draft
              </Button>
            ) : null}
            {matrix.status === 'DRAFT' ? (
              <Button color="error" onClick={() => setPending('delete')}>
                Delete draft
              </Button>
            ) : null}
          </Stack>
        }
      />
      <Stack spacing={2}>
        {actionError ? <Alert severity="error">{actionError}</Alert> : null}
        <FactList
          group="matrix-overview"
          figures={[
            { label: 'Code', value: textOr(matrix.code) },
            { label: 'Status', value: textOr(matrix.status) },
            { label: 'Description', value: textOr(matrix.description, 'None') },
            { label: 'Created by', value: textOr(matrix.createdBy) },
            { label: 'Updated by', value: textOr(matrix.updatedBy) },
          ]}
        />
        {(matrix.versions ?? []).length === 0 ? (
          <Typography color="text.secondary">This matrix has no versions.</Typography>
        ) : (
          (matrix.versions ?? []).map((version) => (
            <Stack key={version.id ?? version.versionNumber} spacing={1}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="h3" component="h2">
                  Version {textOr(version.versionNumber)}
                </Typography>
                {version.status ? <StatusChip status={version.status} /> : null}
              </Stack>
              <FactList
                group={`matrix-version-${version.versionNumber}`}
                figures={[
                  { label: 'Amount band', value: `${moneyText(version.amountMin)} to ${version.amountMax == null ? 'no ceiling' : moneyText(version.amountMax)}` },
                  { label: 'Automation allowed', value: yesNo(version.automatedAllowed) },
                  { label: 'Product', value: textOr(version.productId, 'Any') },
                  { label: 'Segment', value: textOr(version.customerSegment, 'Any') },
                  { label: 'Branch', value: textOr(version.branchId, 'Any') },
                  { label: 'Risk', value: textOr(version.riskRating, 'Any') },
                  { label: 'Collateral', value: textOr(version.collateralStatus, 'Any') },
                  { label: 'Security', value: textOr(version.securityClassification, 'Any') },
                  { label: 'Exception type', value: textOr(version.exceptionType, 'Standard') },
                  { label: 'Activated', value: formatWhen(version.activatedAt) },
                ]}
              />
              <Table aria-label={`Levels for version ${version.versionNumber ?? ''}`}>
                <TableHead>
                  <TableRow>
                    <TableCell>Sequence</TableCell>
                    <TableCell>Stage</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Band</TableCell>
                    <TableCell>Quorum</TableCell>
                    <TableCell>Escalate</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(version.levels ?? []).map((level) => (
                    <TableRow key={level.id ?? `${level.stage}-${level.sequence}`}>
                      <TableCell>{textOr(level.sequence)}</TableCell>
                      <TableCell>{stageLabel(level.stage)}</TableCell>
                      <TableCell>{textOr(level.roleCode)}</TableCell>
                      <TableCell>
                        {moneyText(level.minAmount)} to {level.maxAmount == null ? 'no ceiling' : moneyText(level.maxAmount)}
                      </TableCell>
                      <TableCell>{textOr(level.quorum)}</TableCell>
                      <TableCell>{yesNo(level.escalateOnExpiry)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Stack>
          ))
        )}
      </Stack>
      <ConfirmDialog
        open={pending != null}
        title={pending === 'delete' ? 'Delete this draft matrix?' : 'Activate this draft?'}
        description={
          pending === 'delete'
            ? 'Only an unused draft can be deleted. The approval service rejects the delete when a version has already been published.'
            : 'The previous active version stays stored as superseded. Later approvals use the new version.'
        }
        confirmLabel={pending === 'delete' ? 'Delete draft' : 'Activate draft'}
        destructive={pending === 'delete'}
        loading={activateMutation.isPending || deleteMutation.isPending}
        onConfirm={() => {
          void confirm()
        }}
        onClose={() => setPending(null)}
      />
    </>
  )
}
