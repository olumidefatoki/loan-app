import { Stack, Typography } from '@mui/material'
import { useFormContext } from 'react-hook-form'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { moneyLabel } from '../../loan-products/display'
import { optionLabel, TENURE_UNITS } from '../../loan-products/labels'
import type { ApplicationConstraints, ApplicationFormValues } from '../types'

type TermsStepProps = {
  constraints: ApplicationConstraints
}

export function TermsStep({ constraints }: TermsStepProps) {
  const { control } = useFormContext<ApplicationFormValues>()
  const currency = constraints.currencyCode
  const range =
    constraints.minimumAmount && constraints.maximumAmount
      ? `${moneyLabel(constraints.minimumAmount, currency)} to ${moneyLabel(constraints.maximumAmount, currency)}`
      : 'The product limits apply when you save.'
  const tenor =
    constraints.minimumTenure != null && constraints.maximumTenure != null
      ? `${constraints.minimumTenure} to ${constraints.maximumTenure} ${optionLabel(TENURE_UNITS, constraints.tenureUnit).toLowerCase()}`
      : 'The product tenor applies when you save.'

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">Amount {range}. Tenor {tenor}.</Typography>
      <RhfTextField name="amount" control={control} label="Loan amount" inputMode="numeric" />
      <RhfTextField name="tenure" control={control} label="Tenor" inputMode="numeric" />
    </Stack>
  )
}
