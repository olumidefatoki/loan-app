import { Card, CardContent, Stack, Typography } from '@mui/material'
import { maskValue } from '../../utils/mask'
import { StatusChip } from '../feedback/StatusChip'

export type CustomerSummary = {
  name: string
  customerType?: string | null
  status?: string | null
  reference?: string | null
}

type CustomerSummaryCardProps = {
  customer: CustomerSummary
}

export function CustomerSummaryCard({ customer }: CustomerSummaryCardProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={1}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
            <Typography variant="h3" component="h2">
              {customer.name}
            </Typography>
            {customer.status ? <StatusChip status={customer.status} /> : null}
          </Stack>
          {customer.customerType ? (
            <Typography color="text.secondary">{customer.customerType}</Typography>
          ) : null}
          {customer.reference ? (
            <Typography variant="body2" color="text.secondary">
              Reference {maskValue(customer.reference)}
            </Typography>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  )
}
