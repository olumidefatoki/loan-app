import { Alert, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { QueryState } from '../components/QueryState'
import { ratioText, textOr, yesNo } from '../display'
import { listCreditRules, listScoringModels, ruleWriteBody, updateCreditRule } from '../services/creditApi'
import type { CreditRule } from '../types'

export function ScoringConfigurationPage() {
  useDocumentTitle('Scoring configuration')
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<CreditRule | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const rulesQuery = useQuery({ queryKey: ['credit-rules'], queryFn: listCreditRules })
  const modelsQuery = useQuery({ queryKey: ['credit-models'], queryFn: listScoringModels })
  const toggle = useMutation({
    mutationFn: (rule: CreditRule) => updateCreditRule(rule.id ?? '', ruleWriteBody(rule, !rule.active)),
    onSuccess: () => {
      setSelected(null)
      void queryClient.invalidateQueries({ queryKey: ['credit-rules'] })
    },
    onError: (error) => {
      setSelected(null)
      setActionError(formErrorMessage(error, 'The rule could not be updated'))
    },
  })
  const rules = rulesQuery.data ?? []
  const models = modelsQuery.data ?? []

  return (
    <>
      <PageHeader
        title="Scoring configuration"
        description="Rules, thresholds, and model versions published by the credit service. Changes apply to later assessments and do not rewrite stored scores."
        breadcrumbs={[{ label: 'Credit', to: '/staff/credit' }, { label: 'Scoring configuration' }]}
      />
      <Stack spacing={3}>
        <BackendResultNotice />
        <Alert severity="info">
          Only staff who can manage credit policy can change this configuration. Activation publishes a draft model version. The service does not ask this screen to calculate a score.
        </Alert>
        {actionError ? <Alert severity="error">{actionError}</Alert> : null}
        <Stack spacing={1}>
          <Typography variant="h3" component="h2">
            Assessment rules
          </Typography>
          <Typography color="text.secondary">
            Rule version history is kept on scoring models. Updating a rule replaces the current rule and leaves its code unchanged.
          </Typography>
          <QueryState
            isLoading={rulesQuery.isLoading}
            error={rulesQuery.error}
            onRetry={() => {
              void rulesQuery.refetch()
            }}
            loadingLabel="Loading assessment rules"
          >
            {rules.length === 0 ? (
              <EmptyState title="No assessment rules" description="Rules created in the credit service will be listed here." />
            ) : (
              <Table aria-label="Assessment rules">
                <TableHead>
                  <TableRow>
                    <TableCell>Code</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Segment</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Threshold</TableCell>
                    <TableCell>Failure outcome</TableCell>
                    <TableCell>Policy</TableCell>
                    <TableCell>Active</TableCell>
                    <TableCell>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rules.map((rule) => (
                    <TableRow key={rule.id ?? rule.code}>
                      <TableCell>{textOr(rule.code)}</TableCell>
                      <TableCell>{textOr(rule.name)}</TableCell>
                      <TableCell>{textOr(rule.segment)}</TableCell>
                      <TableCell>{textOr(rule.ruleType)}</TableCell>
                      <TableCell>{ratioText(rule.threshold)}</TableCell>
                      <TableCell>{textOr(rule.failureOutcome)}</TableCell>
                      <TableCell>{textOr(rule.policyVersion)}</TableCell>
                      <TableCell>{yesNo(rule.active)}</TableCell>
                      <TableCell>
                        <Button variant="outlined" onClick={() => setSelected(rule)} disabled={!rule.id}>
                          {rule.active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </QueryState>
        </Stack>
        <Stack spacing={1}>
          <Typography variant="h3" component="h2">
            Scoring models
          </Typography>
          <QueryState
            isLoading={modelsQuery.isLoading}
            error={modelsQuery.error}
            onRetry={() => {
              void modelsQuery.refetch()
            }}
            loadingLabel="Loading scoring models"
          >
            {models.length === 0 ? (
              <EmptyState title="No scoring models" description="Models created in the credit service will be listed here." />
            ) : (
              <Table aria-label="Scoring models">
                <TableHead>
                  <TableRow>
                    <TableCell>Code</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Segment</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Auto-approve minimum</TableCell>
                    <TableCell>Refer minimum</TableCell>
                    <TableCell>Policy</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {models.map((model) => (
                    <TableRow key={model.id ?? model.code}>
                      <TableCell>
                        {model.id ? (
                          <RouterLink to={`/staff/credit/configuration/models/${model.id}`}>{textOr(model.code, 'Open')}</RouterLink>
                        ) : (
                          textOr(model.code)
                        )}
                      </TableCell>
                      <TableCell>{textOr(model.name)}</TableCell>
                      <TableCell>{textOr(model.segment)}</TableCell>
                      <TableCell>{model.status ? <StatusChip status={model.status} /> : 'Not supplied'}</TableCell>
                      <TableCell>{ratioText(model.currentVersion?.decisionThresholds?.autoApproveMinimum)}</TableCell>
                      <TableCell>{ratioText(model.currentVersion?.decisionThresholds?.referMinimum)}</TableCell>
                      <TableCell>{textOr(model.currentVersion?.policyVersion)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </QueryState>
        </Stack>
        <ConfirmDialog
          open={selected != null}
          title={selected?.active ? 'Deactivate rule' : 'Activate rule'}
          description={
            selected
              ? `${selected.active ? 'Deactivate' : 'Activate'} ${textOr(selected.code)} for later assessments. Scores already stored are not recalculated.`
              : ''
          }
          confirmLabel={selected?.active ? 'Deactivate' : 'Activate'}
          destructive={Boolean(selected?.active)}
          loading={toggle.isPending}
          onConfirm={() => {
            if (selected) {
              toggle.mutate(selected)
            }
          }}
          onClose={() => setSelected(null)}
        />
      </Stack>
    </>
  )
}
