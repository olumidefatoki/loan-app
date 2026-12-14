import { Alert, Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { listBankAccounts } from '../../customers/services'
import { optionLabel, REPAYMENT_FREQUENCIES } from '../../loan-products/labels'
import { applicationErrorText } from '../formErrors'
import type { ApplicationConstraints, ApplicationFormValues } from '../types'

type RepaymentStepProps = {
  customerId: string | null
  constraints: ApplicationConstraints
  maskedAccount: string | null
}

export function RepaymentStep({ customerId, constraints, maskedAccount }: RepaymentStepProps) {
  const { control, watch } = useFormContext<ApplicationFormValues>()
  const obligations = useFieldArray({ control, name: 'obligations' })
  const guarantors = useFieldArray({ control, name: 'guarantors' })
  const collaterals = useFieldArray({ control, name: 'collaterals' })
  const selectedAccount = watch('disbursementAccountId')
  const accounts = useQuery({
    queryKey: ['loan-application-accounts', customerId],
    queryFn: () => listBankAccounts(customerId ?? ''),
    enabled: Boolean(customerId),
  })
  const verified = (accounts.data ?? []).filter((account) => account.verificationStatus === 'VERIFIED')
  const frequency = constraints.repaymentFrequency
  const showGuarantors = constraints.guarantorRequired || guarantors.fields.length > 0
  const showCollateral = constraints.secured || constraints.collateralRules.length > 0 || collaterals.fields.length > 0

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        {frequency
          ? `This product is repaid ${optionLabel(REPAYMENT_FREQUENCIES, frequency).toLowerCase()}. Choose the verified account that will receive the loan, and declare existing repayments.`
          : 'Choose the verified account that will receive the loan, and declare existing repayments.'}
      </Typography>
      {accounts.isLoading ? <Typography>Loading accounts…</Typography> : null}
      {accounts.error ? <Alert severity="error">{applicationErrorText(accounts.error, 'Accounts could not be loaded.')}</Alert> : null}
      {accounts.data && verified.length === 0 ? (
        <Alert severity="warning">A verified account is required before this application can be submitted.</Alert>
      ) : null}
      <Controller
        name="disbursementAccountId"
        control={control}
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            select
            label="Disbursement account"
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          >
            <MenuItem value="">Select an account</MenuItem>
            {verified.map((account) => (
              <MenuItem key={account.id} value={account.id}>
                {account.bankName} · {account.accountNumberMasked}
                {account.accountName ? ` · ${account.accountName}` : ''}
              </MenuItem>
            ))}
            {selectedAccount && !verified.some((account) => account.id === selectedAccount) ? (
              <MenuItem value={selectedAccount}>{maskedAccount || 'Saved account'}</MenuItem>
            ) : null}
          </TextField>
        )}
      />
      <FormSection title="Existing obligations" description="Loans and credit the customer already repays. Leave this empty if there are none.">
        {obligations.fields.map((row, index) => (
          <Stack key={row.id} spacing={1.5}>
            <RhfTextField name={`obligations.${index}.lender`} control={control} label="Lender" />
            <RhfTextField name={`obligations.${index}.outstandingBalance`} control={control} label="Outstanding balance" inputMode="numeric" />
            <RhfTextField name={`obligations.${index}.monthlyRepayment`} control={control} label="Monthly repayment" inputMode="numeric" />
            <Button type="button" onClick={() => obligations.remove(index)}>
              Remove obligation
            </Button>
          </Stack>
        ))}
        <Button type="button" variant="outlined" onClick={() => obligations.append({ lender: '', outstandingBalance: '', monthlyRepayment: '' })}>
          Add obligation
        </Button>
      </FormSection>
      {showGuarantors ? (
        <FormSection
          title="Guarantors"
          description={
            constraints.guarantorRequired
              ? `At least ${constraints.minimumGuarantors} guarantor is required.`
              : 'Guarantors already saved on this draft.'
          }
        >
          {guarantors.fields.map((row, index) => (
            <Stack key={row.id} spacing={1.5}>
              <RhfTextField name={`guarantors.${index}.fullName`} control={control} label="Full name" />
              <RhfTextField name={`guarantors.${index}.phoneNumber`} control={control} label="Phone" inputMode="tel" />
              <RhfTextField name={`guarantors.${index}.email`} control={control} label="Email" />
              <RhfTextField name={`guarantors.${index}.relationship`} control={control} label="Relationship" />
              <RhfTextField name={`guarantors.${index}.occupation`} control={control} label="Occupation" />
              <RhfTextField name={`guarantors.${index}.addressLine`} control={control} label="Address" />
              <Button type="button" onClick={() => guarantors.remove(index)}>
                Remove guarantor
              </Button>
            </Stack>
          ))}
          <Button
            type="button"
            variant="outlined"
            onClick={() =>
              guarantors.append({ fullName: '', phoneNumber: '', email: '', relationship: '', occupation: '', addressLine: '' })
            }
          >
            Add guarantor
          </Button>
        </FormSection>
      ) : null}
      {showCollateral ? (
        <FormSection
          title="Collateral"
          description="Secured products need collateral that meets the product coverage. Unsecured products do not ask for collateral."
        >
          {constraints.collateralRules.map((rule) => (
            <Typography key={rule.collateralType} color="text.secondary">
              {rule.collateralType}
              {rule.mandatory && rule.minimumCoveragePercent ? ` must cover at least ${rule.minimumCoveragePercent}% of the amount.` : ' is accepted.'}
              {rule.description ? ` ${rule.description}` : ''}
            </Typography>
          ))}
          {collaterals.fields.map((row, index) => (
            <Stack key={row.id} spacing={1.5}>
              {constraints.collateralRules.length > 0 ? (
                <Controller
                  name={`collaterals.${index}.collateralType`}
                  control={control}
                  render={({ field, fieldState }) => (
                    <TextField {...field} select label="Collateral type" error={Boolean(fieldState.error)} helperText={fieldState.error?.message}>
                      <MenuItem value="">Select a type</MenuItem>
                      {constraints.collateralRules.map((rule) => (
                        <MenuItem key={rule.collateralType} value={rule.collateralType}>
                          {rule.collateralType}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              ) : (
                <RhfTextField name={`collaterals.${index}.collateralType`} control={control} label="Collateral type" />
              )}
              <RhfTextField name={`collaterals.${index}.description`} control={control} label="Description" />
              <RhfTextField name={`collaterals.${index}.estimatedValue`} control={control} label="Estimated value" inputMode="numeric" />
              <RhfTextField name={`collaterals.${index}.ownerName`} control={control} label="Owner" />
              <RhfTextField name={`collaterals.${index}.location`} control={control} label="Location" />
              <Button type="button" onClick={() => collaterals.remove(index)}>
                Remove collateral
              </Button>
            </Stack>
          ))}
          <Button
            type="button"
            variant="outlined"
            onClick={() => collaterals.append({ collateralType: '', description: '', estimatedValue: '', ownerName: '', location: '' })}
          >
            Add collateral
          </Button>
        </FormSection>
      ) : (
        <Typography color="text.secondary">This product is unsecured, so collateral is not collected.</Typography>
      )}
    </Stack>
  )
}
