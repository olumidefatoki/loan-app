import { Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { hasPermission } from '../../../utils/permissions'
import { isUuid } from '../../../utils/ids'
import { useAuth } from '../../authentication/hooks/useAuth'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { textOr } from '../display'
import { labelOf, VERIFICATION_STATUSES } from '../labels'
import { listCollaterals } from '../services/collateralApi'

const STATUSES = ['PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'RELEASED'] as const

export function CollateralDashboardPage() {
  useDocumentTitle('Collateral')
  const { user } = useAuth()
  const navigate = useNavigate()
  const canManage = hasPermission(user?.permissions, 'COLLATERAL_MANAGE')
  const canRegisterGuarantor = hasPermission(user?.permissions, 'GUARANTOR_MANAGE')
  const [guarantorId, setGuarantorId] = useState('')
  const [lookupError, setLookupError] = useState<string | null>(null)

  const counts = useQuery({
    queryKey: ['collateral-dashboard-counts'],
    queryFn: async () => {
      const pages = await Promise.all(STATUSES.map((status) => listCollaterals({ status, page: 0, size: 1 })))
      return Object.fromEntries(STATUSES.map((status, index) => [status, pages[index]?.total ?? 0])) as Record<(typeof STATUSES)[number], number>
    },
  })
  const recent = useQuery({
    queryKey: ['collateral-dashboard-recent'],
    queryFn: () => listCollaterals({ page: 0, size: 5 }),
  })

  return (
    <>
      <PageHeader
        title="Collateral"
        description="Security register for land, buildings, vehicles, equipment, inventory, fixed deposits, and other approved assets."
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button component={RouterLink} to="/staff/collateral/list" variant="contained">
              Collateral listing
            </Button>
            {canManage ? (
              <Button component={RouterLink} to="/staff/collateral/register" variant="outlined">
                Register collateral
              </Button>
            ) : null}
            {canRegisterGuarantor ? (
              <Button component={RouterLink} to="/staff/collateral/guarantors/register" variant="outlined">
                Register guarantor
              </Button>
            ) : null}
          </Stack>
        }
      />
      <Stack spacing={2}>
        <QueryState
          isLoading={counts.isLoading}
          error={counts.error}
          onRetry={() => void counts.refetch()}
          loadingLabel="Loading the collateral dashboard"
        >
          <Card>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h3" component="h2">
                  Register position
                </Typography>
                <Typography color="text.secondary">Counts are the totals returned by the collateral listing for each verification status.</Typography>
                <FactList
                  group="collateral-dashboard"
                  figures={VERIFICATION_STATUSES.map((status) => ({
                    label: status.label,
                    value: textOr(counts.data?.[status.value as (typeof STATUSES)[number]]),
                  }))}
                />
              </Stack>
            </CardContent>
          </Card>
        </QueryState>
        <QueryState
          isLoading={recent.isLoading}
          error={recent.error}
          onRetry={() => void recent.refetch()}
          loadingLabel="Loading recent collateral"
        >
          <Card>
            <CardContent>
              <Stack spacing={1.5}>
                <Typography variant="h3" component="h2">
                  Recent collateral
                </Typography>
                {(recent.data?.items ?? []).length === 0 ? <Typography>No collateral has been registered.</Typography> : null}
                {(recent.data?.items ?? []).map((item) => (
                  <Button key={item.id} component={RouterLink} to={`/staff/collateral/${item.id}`} sx={{ justifyContent: 'flex-start' }}>
                    {textOr(item.reference, 'Open record')} · {labelOf(item.collateralType)} · {labelOf(item.verificationStatus)}
                  </Button>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </QueryState>
        <Card>
          <CardContent>
            <Stack spacing={1.5} component="form" onSubmit={(event) => event.preventDefault()}>
              <Typography variant="h3" component="h2">
                Open a guarantor
              </Typography>
              <Typography color="text.secondary">Guarantors are opened by the id returned when they are registered. Consent status is on the guarantor record.</Typography>
              <TextField
                label="Guarantor id"
                value={guarantorId}
                onChange={(event) => setGuarantorId(event.target.value)}
                error={Boolean(lookupError)}
                helperText={lookupError}
              />
              <Button
                type="button"
                variant="contained"
                onClick={() => {
                  const id = guarantorId.trim()
                  if (!isUuid(id)) {
                    setLookupError('Enter the guarantor id.')
                    return
                  }
                  setLookupError(null)
                  void navigate(`/staff/collateral/guarantors/${id}`)
                }}
              >
                Open guarantor
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </>
  )
}
