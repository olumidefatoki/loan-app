import { Checkbox, FormControlLabel, Stack, Typography } from '@mui/material'
import { Controller, useFormContext } from 'react-hook-form'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { RhfDateField } from '../../customers/components/RhfDateField'
import { RhfSelect } from '../../customers/components/RhfSelect'
import { EMPLOYMENT_STATUSES } from '../labels'
import type { ApplicationConstraints, ApplicationFormValues } from '../types'

type FinancialStepProps = {
  constraints: ApplicationConstraints
}

export function FinancialStep({ constraints }: FinancialStepProps) {
  const { control, watch } = useFormContext<ApplicationFormValues>()
  const employment = watch('employmentStatus')
  const needsEmployer = employment === 'EMPLOYED' || employment === 'SELF_EMPLOYED'

  if (constraints.segment === 'SME') {
    return (
      <Stack spacing={2}>
        <Typography color="text.secondary">
          Business turnover, operating expenses, cash flow, liabilities, and the person authorised to borrow.
        </Typography>
        <RhfTextField name="annualTurnover" control={control} label="Annual turnover" inputMode="numeric" />
        <RhfTextField name="monthlyTurnover" control={control} label="Monthly turnover" inputMode="numeric" />
        <RhfTextField name="operatingExpenses" control={control} label="Operating expenses" inputMode="numeric" />
        <RhfTextField name="monthlyCashFlow" control={control} label="Monthly cash flow" inputMode="numeric" />
        <RhfTextField name="businessLiabilities" control={control} label="Business liabilities" inputMode="numeric" />
        <Controller
          name="authorisedToBorrow"
          control={control}
          render={({ field, fieldState }) => (
            <FormControlLabel
              control={<Checkbox checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />}
              label="An authorised person approves this borrowing"
              slotProps={{ typography: { color: fieldState.error ? 'error' : undefined } }}
            />
          )}
        />
        <RhfTextField name="authorisedBorrowerName" control={control} label="Authorised borrower" />
        <RhfTextField name="authorisedBorrowingLimit" control={control} label="Authorised borrowing limit" inputMode="numeric" />
      </Stack>
    )
  }

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">Personal income, expenses, and employment for this application.</Typography>
      <RhfTextField name="monthlyIncome" control={control} label="Monthly income" inputMode="numeric" />
      <RhfTextField name="otherIncome" control={control} label="Other income" inputMode="numeric" />
      <RhfTextField name="monthlyExpenses" control={control} label="Monthly expenses" inputMode="numeric" />
      <RhfSelect name="employmentStatus" control={control} label="Employment" options={EMPLOYMENT_STATUSES} />
      {needsEmployer ? <RhfTextField name="employerName" control={control} label="Employer" /> : null}
      <RhfTextField name="jobTitle" control={control} label="Job title" />
      <RhfDateField name="employmentStartDate" control={control} label="Employment start date" />
    </Stack>
  )
}
