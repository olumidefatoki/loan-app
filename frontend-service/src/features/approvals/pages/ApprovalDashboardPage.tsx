import { Alert, Button, Card, CardContent, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { useAuth } from '../../authentication/hooks/useAuth'
import { canManageMatrix, canOpenApproval } from '../access'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { formatWhen, moneyText, stageLabel, textOr, yesNo } from '../display'
import { openApprovalSchema, type OpenApprovalValues } from '../schemas'
import { createApproval, listMyApprovalQueue } from '../services/approvalApi'

export function ApprovalDashboardPage() {
  useDocumentTitle('Approvals')
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const canOpen = canOpenApproval(user?.permissions)
  const canConfigure = canManageMatrix(user?.permissions)
  const [openError, setOpenError] = useState<string | null>(null)
  const form = useForm<OpenApprovalValues>({
    resolver: zodResolver(openApprovalSchema),
    defaultValues: { applicationId: '', exceptionType: '', reason: '' },
  })
  const summaryQuery = useQuery({
    queryKey: ['approval-queue', 0, 1],
    queryFn: () => listMyApprovalQueue(0, 1),
  })
  const recentQuery = useQuery({
    queryKey: ['approval-queue', 0, 5],
    queryFn: () => listMyApprovalQueue(0, 5),
  })
  const openMutation = useMutation({
    mutationFn: (values: OpenApprovalValues) =>
      createApproval({
        applicationId: values.applicationId,
        exceptionType: values.exceptionType.trim() || null,
        reason: values.reason.trim() || null,
      }),
    onSuccess: (approval) => {
      void queryClient.invalidateQueries({ queryKey: ['approval-queue'] })
      if (approval.id) {
        void navigate(`/staff/approvals/${approval.id}`)
      }
    },
  })

  async function onOpen(values: OpenApprovalValues) {
    setOpenError(null)
    try {
      await openMutation.mutateAsync(values)
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setOpenError(formErrorMessage(error, 'The approval could not be opened'))
    }
  }

  const recent = recentQuery.data?.items ?? []

  return (
    <>
      <PageHeader
        title="Approvals"
        description="Open loan approvals the service has assigned to you, including requests that match your stage and delegated limit."
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button component={RouterLink} to="/staff/approvals/pending" variant="contained">
              My pending approvals
            </Button>
            <Button component={RouterLink} to="/staff/approvals/queue" variant="outlined">
              Approval queue
            </Button>
            {canConfigure ? (
              <Button component={RouterLink} to="/staff/approvals/matrices" variant="outlined">
                Approval matrix
              </Button>
            ) : null}
            {canConfigure ? (
              <Button component={RouterLink} to="/staff/approvals/delegations" variant="outlined">
                Delegated limits
              </Button>
            ) : null}
          </Stack>
        }
      />
      <Stack spacing={2}>
        <QueryState
          isLoading={summaryQuery.isLoading}
          error={summaryQuery.error}
          onRetry={() => {
            void summaryQuery.refetch()
          }}
          loadingLabel="Loading assigned approvals"
        >
          <Card>
            <CardContent>
              <FactList
                group="approval-dashboard"
                figures={[{ label: 'Assigned open approvals', value: textOr(summaryQuery.data?.total, '0') }]}
              />
            </CardContent>
          </Card>
        </QueryState>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h3" component="h2">
                Latest assigned work
              </Typography>
              {recentQuery.isLoading ? <Typography color="text.secondary">Loading assigned approvals</Typography> : null}
              {recentQuery.error ? <Alert severity="error">{formErrorMessage(recentQuery.error, 'The queue could not be loaded')}</Alert> : null}
              {recent.length === 0 && !recentQuery.isLoading && !recentQuery.error ? (
                <Typography color="text.secondary">No open approval is assigned to you.</Typography>
              ) : null}
              {recent.length > 0 ? (
                <Table aria-label="Latest assigned approvals">
                  <TableHead>
                    <TableRow>
                      <TableCell>Reference</TableCell>
                      <TableCell>Amount</TableCell>
                      <TableCell>Stage</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Automated</TableCell>
                      <TableCell>Expires</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recent.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <RouterLink to={`/staff/approvals/${item.id}`}>{textOr(item.reference, 'Open')}</RouterLink>
                        </TableCell>
                        <TableCell>{moneyText(item.amount, item.currencyCode ?? 'NGN')}</TableCell>
                        <TableCell>{stageLabel(item.stage)}</TableCell>
                        <TableCell>{item.status ? <StatusChip status={item.status} /> : 'Not supplied'}</TableCell>
                        <TableCell>{yesNo(item.automated)}</TableCell>
                        <TableCell>{formatWhen(item.expiresAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : null}
            </Stack>
          </CardContent>
        </Card>
        {canOpen ? (
          <FormSection
            title="Request approval"
            description="Opens an approval for an application in credit assessment. Leave the exception type blank for the standard matrix. An exception type routes the request to a matrix for that condition, and the service still requires a different checker. When every automated gate is clear, the service can complete the request itself."
          >
            <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onOpen)} noValidate>
              {openError ? <Alert severity="error">{openError}</Alert> : null}
              <RhfTextField name="applicationId" control={form.control} label="Application id" />
              <RhfTextField name="exceptionType" control={form.control} label="Exception type" />
              <RhfTextField name="reason" control={form.control} label="Reason" />
              <FormActions submitLabel="Request approval" loading={form.formState.isSubmitting} />
            </Stack>
          </FormSection>
        ) : null}
      </Stack>
    </>
  )
}
