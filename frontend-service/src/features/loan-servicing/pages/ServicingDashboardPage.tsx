import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import { useQueries, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { isUuid } from '../../../utils/ids'
import { loanPath, loansHome } from '../access'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { moneyText, textOr } from '../display'
import { labelOf } from '../labels'
import { listLoanAccounts } from '../services/servicingApi'
import type { ServicingPortal } from '../types'

const COUNT_STATUSES = ['ACTIVE', 'OVERDUE', 'PENDING_ACTIVATION', 'CLOSED'] as const

type ServicingDashboardPageProps = {
  portal: ServicingPortal
}

export function ServicingDashboardPage({ portal }: ServicingDashboardPageProps) {
  useDocumentTitle('Loan servicing')
  const navigate = useNavigate()
  const home = loansHome(portal)
  const [accountId, setAccountId] = useState('')
  const [lookupError, setLookupError] = useState<string | null>(null)

  const recent = useQuery({
    queryKey: ['loan-accounts', 'recent'],
    queryFn: () => listLoanAccounts({ page: 0, size: 5 }),
  })
  const counts = useQueries({
    queries: COUNT_STATUSES.map((status) => ({
      queryKey: ['loan-accounts-count', status],
      queryFn: () => listLoanAccounts({ page: 0, size: 1, status }),
    })),
  })

  const countError = counts.find((query) => query.error)?.error
  const countsLoading = counts.some((query) => query.isLoading)

  return (
    <>
      <PageHeader
        title="Loan servicing"
        description="Counts and balances come from the loan account service. This screen does not add balances together."
        actions={
          <Button component={RouterLink} to={`${home}/accounts`} variant="contained">
            Loan accounts
          </Button>
        }
      />
      <Stack spacing={2}>
        <QueryState
          isLoading={countsLoading}
          error={countError}
          onRetry={() => {
            for (const query of counts) {
              void query.refetch()
            }
          }}
          loadingLabel="Loading loan account counts"
        >
          <Card>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h3" component="h2">
                  Accounts
                </Typography>
                <FactList
                  group="servicing-counts"
                  figures={[
                    { label: 'Visible accounts', value: textOr(recent.data?.total, '…') },
                    ...COUNT_STATUSES.map((status, index) => ({
                      label: labelOf(status),
                      value: textOr(counts[index]?.data?.total, 'Not supplied'),
                    })),
                  ]}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {COUNT_STATUSES.map((status) => (
                    <Button key={status} component={RouterLink} to={`${home}/accounts?status=${status}`} variant="outlined">
                      {labelOf(status)}
                    </Button>
                  ))}
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </QueryState>
        <Card>
          <CardContent>
            <Stack
              component="form"
              spacing={1.5}
              onSubmit={(event) => {
                event.preventDefault()
                const value = accountId.trim()
                if (!isUuid(value)) {
                  setLookupError('Enter the loan account id.')
                  return
                }
                setLookupError(null)
                void navigate(loanPath(portal, value))
              }}
            >
              <Typography variant="h3" component="h2">
                Open a loan account
              </Typography>
              <TextField
                label="Loan account id"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                helperText={lookupError}
                error={Boolean(lookupError)}
              />
              <Button type="submit" variant="outlined" sx={{ alignSelf: 'flex-start' }}>
                Open account
              </Button>
            </Stack>
          </CardContent>
        </Card>
        <QueryState
          isLoading={recent.isLoading}
          error={recent.error}
          onRetry={() => void recent.refetch()}
          loadingLabel="Loading recent loan accounts"
        >
          <Card>
            <CardContent>
              <Stack spacing={1.5}>
                <Typography variant="h3" component="h2">
                  Recent accounts
                </Typography>
                {(recent.data?.items ?? []).length === 0 ? <Typography>No loan accounts are visible to you.</Typography> : null}
                {(recent.data?.items ?? []).map((account) => (
                  <Stack key={account.id} direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'center' } }}>
                    <Button component={RouterLink} to={loanPath(portal, account.id)} sx={{ justifyContent: 'flex-start' }}>
                      {textOr(account.reference, 'Open account')} · {moneyText(account.totalOutstanding, account.currencyCode)}
                    </Button>
                    {account.status ? <StatusChip status={account.status} /> : null}
                  </Stack>
                ))}
                {recent.data && recent.data.total > recent.data.items.length ? (
                  <Alert severity="info">The latest {recent.data.items.length} of {recent.data.total} accounts are listed here.</Alert>
                ) : null}
              </Stack>
            </CardContent>
          </Card>
        </QueryState>
      </Stack>
    </>
  )
}
