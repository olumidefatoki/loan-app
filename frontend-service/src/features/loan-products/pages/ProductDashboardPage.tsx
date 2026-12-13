import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { useQueries } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { QueryState } from '../components/QueryState'
import { PRODUCT_STATUSES } from '../labels'
import { listLoanProducts } from '../services'

export function ProductDashboardPage() {
  useDocumentTitle('Loan products')
  const { user } = useAuth()
  const canManage = hasPermission(user?.permissions, 'LOAN_PRODUCT_MANAGE')
  const counts = useQueries({
    queries: PRODUCT_STATUSES.map((status) => ({
      queryKey: ['loan-products', 'count', status],
      queryFn: () => listLoanProducts({ status, page: 0, size: 1 }),
    })),
  })
  const loading = counts.some((query) => query.isLoading)
  const error = counts.find((query) => query.error)?.error

  return (
    <>
      <PageHeader
        title="Loan products"
        description="Catalogue, drafts, and the version in force. A new version does not change loans already booked."
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button component={RouterLink} to="/staff/loan-products/catalogue" variant="outlined">
              Product listing
            </Button>
            {canManage ? (
              <Button component={RouterLink} to="/staff/loan-products/new" variant="contained">
                Create product
              </Button>
            ) : null}
          </Stack>
        }
      />
      <QueryState
        isLoading={loading}
        error={error}
        onRetry={() => {
          for (const query of counts) {
            void query.refetch()
          }
        }}
        loadingLabel="Loading the loan product catalogue"
      >
        <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
          {PRODUCT_STATUSES.map((status, index) => (
            <Card key={status} sx={{ minWidth: 180, flex: '1 1 180px' }}>
              <CardContent>
                <Stack spacing={1}>
                  <Typography color="text.secondary">{status.replaceAll('_', ' ')}</Typography>
                  <Typography variant="h2" component="p">
                    {counts[index]?.data?.total ?? 0}
                  </Typography>
                  <Button component={RouterLink} to={`/staff/loan-products/catalogue?status=${status}`} size="small">
                    View
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </QueryState>
    </>
  )
}
