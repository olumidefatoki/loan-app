import { Alert, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { MetricList } from '../components/MetricList'
import { QueryState } from '../components/QueryState'
import { formatWhen, ratioText, textOr } from '../display'
import { isUuid } from '../ids'
import { activateScoringModel, getScoringModel } from '../services/creditApi'

export function ScoringModelPage() {
  useDocumentTitle('Scoring model')
  const { modelId } = useParams()
  const id = isUuid(modelId) ? modelId : null
  const queryClient = useQueryClient()
  const [confirm, setConfirm] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const modelQuery = useQuery({
    queryKey: ['credit-model', id],
    queryFn: () => getScoringModel(id ?? ''),
    enabled: id != null,
  })
  const activate = useMutation({
    mutationFn: () => activateScoringModel(id ?? ''),
    onSuccess: () => {
      setConfirm(false)
      void queryClient.invalidateQueries({ queryKey: ['credit-model', id] })
      void queryClient.invalidateQueries({ queryKey: ['credit-models'] })
    },
    onError: (error) => {
      setConfirm(false)
      setActionError(formErrorMessage(error, 'The draft could not be activated'))
    },
  })

  if (!id) {
    return <ErrorState title="Scoring model not found" message="The model id is not valid." />
  }

  const model = modelQuery.data
  const versions = model?.versions ?? (model?.currentVersion ? [model.currentVersion] : [])
  const hasDraft = versions.some((version) => version.status === 'DRAFT')
  const bands = model?.currentVersion?.riskCategories ?? []
  const thresholds = model?.currentVersion?.decisionThresholds

  return (
    <>
      <PageHeader
        title={textOr(model?.name, 'Scoring model')}
        description="Thresholds, risk categories, and version history returned for this model."
        breadcrumbs={[
          { label: 'Credit', to: '/staff/credit' },
          { label: 'Scoring configuration', to: '/staff/credit/configuration' },
          { label: textOr(model?.code, 'Model') },
        ]}
        actions={
          hasDraft ? (
            <Button variant="contained" onClick={() => setConfirm(true)}>
              Activate draft
            </Button>
          ) : undefined
        }
      />
      <QueryState
        isLoading={modelQuery.isLoading}
        error={modelQuery.error}
        onRetry={() => {
          void modelQuery.refetch()
        }}
        loadingLabel="Loading the scoring model"
      >
        {model ? (
          <Stack spacing={2}>
            <BackendResultNotice />
            {actionError ? <Alert severity="error">{actionError}</Alert> : null}
            {!hasDraft ? (
              <Alert severity="info">There is no draft version waiting for activation.</Alert>
            ) : (
              <Alert severity="warning">
                Activating the draft publishes it for later assessments. Stored assessment scores keep the model version they were calculated with.
              </Alert>
            )}
            <MetricList
              group="model-thresholds"
              figures={[
                { label: 'Auto-approve minimum', value: ratioText(thresholds?.autoApproveMinimum) },
                { label: 'Refer minimum', value: ratioText(thresholds?.referMinimum) },
                { label: 'Current policy', value: textOr(model.currentVersion?.policyVersion) },
                { label: 'Model status', value: textOr(model.status) },
              ]}
            />
            <Typography variant="h3" component="h2">
              Risk categories
            </Typography>
            {bands.length === 0 ? (
              <EmptyState title="No risk categories" description="The current version did not return risk bands." />
            ) : (
              <Table aria-label="Risk categories">
                <TableHead>
                  <TableRow>
                    <TableCell>Category</TableCell>
                    <TableCell>Minimum score</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {bands.map((band, index) => (
                    <TableRow key={band.code ?? `band-${index}`}>
                      <TableCell>{textOr(band.code)}</TableCell>
                      <TableCell>{ratioText(band.minimumScore)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <Typography variant="h3" component="h2">
              Version history
            </Typography>
            {versions.length === 0 ? (
              <EmptyState title="No versions" description="The credit service did not return version history." />
            ) : (
              <Table aria-label="Scoring version history">
                <TableHead>
                  <TableRow>
                    <TableCell>Version</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Policy</TableCell>
                    <TableCell>Auto-approve minimum</TableCell>
                    <TableCell>Refer minimum</TableCell>
                    <TableCell>Activated</TableCell>
                    <TableCell>Change reason</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {versions.map((version, index) => (
                    <TableRow key={version.id ?? `version-${index}`}>
                      <TableCell>{textOr(version.versionNumber)}</TableCell>
                      <TableCell>{version.status ? <StatusChip status={version.status} /> : 'Not supplied'}</TableCell>
                      <TableCell>{textOr(version.policyVersion)}</TableCell>
                      <TableCell>{ratioText(version.decisionThresholds?.autoApproveMinimum)}</TableCell>
                      <TableCell>{ratioText(version.decisionThresholds?.referMinimum)}</TableCell>
                      <TableCell>{formatWhen(version.activatedAt)}</TableCell>
                      <TableCell>{textOr(version.changeReason, 'None recorded')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Stack>
        ) : null}
      </QueryState>
      <ConfirmDialog
        open={confirm}
        title="Activate draft version"
        description="Later assessments will use this draft. Scores already stored stay on their original model version."
        confirmLabel="Activate draft"
        loading={activate.isPending}
        onConfirm={() => activate.mutate()}
        onClose={() => setConfirm(false)}
      />
    </>
  )
}
