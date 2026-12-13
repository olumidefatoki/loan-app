import { Typography, type TypographyProps } from '@mui/material'
import { formatMoney } from '../../utils/money'

type CurrencyDisplayProps = {
  amount: string
  currency: string
  variant?: TypographyProps['variant']
  component?: TypographyProps['component']
}

export function CurrencyDisplay({ amount, currency, variant = 'body1', component = 'span' }: CurrencyDisplayProps) {
  return (
    <Typography variant={variant} component={component} sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
      {formatMoney(amount, currency)}
    </Typography>
  )
}
