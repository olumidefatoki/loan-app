import { Stack, Typography } from '@mui/material'
import { formatDate, periodText } from '../figures'

type PeriodNoteProps = {
  bounded?: boolean | null
  start?: string | null
  end?: string | null
  stockDate?: string | null
  stockBasis?: string | null
}

export function PeriodNote({ bounded, start, end, stockDate, stockBasis }: PeriodNoteProps) {
  return (
    <Typography color="text.secondary">
      {periodText(bounded, start, end)}
      {stockDate ? ` Stock date ${formatDate(stockDate)}.` : ''}
      {stockBasis ? ` ${stockBasis}` : ''}
    </Typography>
  )
}

export function RuleNote({ rules }: { rules: readonly string[] }) {
  if (rules.length === 0) {
    return null
  }
  return (
    <Stack spacing={0.5}>
      {rules.map((rule) => (
        <Typography key={rule} color="text.secondary">
          {rule}
        </Typography>
      ))}
    </Stack>
  )
}

export function TrendNote() {
  return (
    <Typography color="text.secondary">
      Monthly disbursements, monthly repayments, portfolio trends, and PAR trends are not plotted. These reports return one total for the selected period, not a month-by-month series.
    </Typography>
  )
}
