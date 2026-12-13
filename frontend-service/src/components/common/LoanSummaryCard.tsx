import { Card, CardContent, Stack, Typography } from '@mui/material'
import { maskValue } from '../../utils/mask'
import { StatusChip } from '../feedback/StatusChip'
import { CurrencyDisplay } from './CurrencyDisplay'

export type LoanSummary = {
  productName: string
  amount: string
  currency: string
  status?: string | null
  reference?: string | null
}

type LoanSummaryCardProps = {
  loan: LoanSummary
}

export function LoanSummaryCard({ loan }: LoanSummaryCardProps) {
  return (
    <Card>
      <CardContent>
        <Stack spacing={1}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
            <Typography variant="h3" component="h2">
              {loan.productName}
            </Typography>
            {loan.status ? <StatusChip status={loan.status} /> : null}
          </Stack>
          <CurrencyDisplay amount={loan.amount} currency={loan.currency} variant="h3" component="p" />
          {loan.reference ? (
            <Typography variant="body2" color="text.secondary">
              Reference {maskValue(loan.reference)}
            </Typography>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  )
}
