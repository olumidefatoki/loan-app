import { Alert, Button, Checkbox, FormControlLabel, MenuItem, Stack, TextField } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useFieldArray, useForm, type Control, type FieldPath } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { stageLabel } from '../display'
import {
  APPROVAL_STAGES,
  COLLATERAL_POSITIONS,
  CUSTOMER_SEGMENTS,
  RISK_RATINGS,
  SECURITY_CLASSES,
  emptyLevel,
  matrixSchema,
  type MatrixFormValues,
} from '../schemas'

type MatrixEditorProps = {
  initialValues: MatrixFormValues
  submitLabel: string
  codeLocked?: boolean
  onSave: (values: MatrixFormValues) => Promise<void>
}

export function MatrixEditor({ initialValues, submitLabel, codeLocked = false, onSave }: MatrixEditorProps) {
  const [rootError, setRootError] = useState<string | null>(null)
  const form = useForm<MatrixFormValues>({
    resolver: zodResolver(matrixSchema),
    defaultValues: initialValues,
  })
  const levels = useFieldArray({ control: form.control, name: 'levels' })

  async function onSubmit(values: MatrixFormValues) {
    setRootError(null)
    try {
      await onSave(values)
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      setRootError(formErrorMessage(error, 'The approval matrix could not be saved'))
    }
  }

  return (
    <Stack component="form" spacing={2} onSubmit={form.handleSubmit(onSubmit)} noValidate>
      {rootError ? <Alert severity="error">{rootError}</Alert> : null}
      {form.formState.errors.levels?.message ? <Alert severity="error">{form.formState.errors.levels.message}</Alert> : null}
      <FormSection title="Matrix" description="A draft can be edited. Activating it publishes a new version and leaves approvals already in flight on the version they were opened against.">
        <RhfTextField name="code" control={form.control} label="Code" disabled={codeLocked} />
        <RhfTextField name="name" control={form.control} label="Name" />
        <RhfTextField name="description" control={form.control} label="Description" />
        <Controller
          name="automatedAllowed"
          control={form.control}
          render={({ field }) => (
            <FormControlLabel
              control={<Checkbox checked={field.value} onChange={(_, checked) => field.onChange(checked)} />}
              label="Automation is allowed when every required level is automated and the credit gates are clear"
            />
          )}
        />
        <RhfTextField name="amountMin" control={form.control} label="Minimum amount" />
        <RhfTextField name="amountMax" control={form.control} label="Maximum amount" />
      </FormSection>
      <FormSection title="Match criteria" description="Blank criteria match any application. An exception type selects this matrix only for that exception.">
        <RhfTextField name="productId" control={form.control} label="Product id" />
        <TokenField name="customerSegment" control={form.control} label="Customer segment" options={CUSTOMER_SEGMENTS} />
        <RhfTextField name="branchId" control={form.control} label="Branch id" />
        <TokenField name="riskRating" control={form.control} label="Risk rating" options={RISK_RATINGS} />
        <TokenField name="collateralStatus" control={form.control} label="Collateral position" options={COLLATERAL_POSITIONS} />
        <TokenField name="securityClassification" control={form.control} label="Security" options={SECURITY_CLASSES} />
        <RhfTextField name="exceptionType" control={form.control} label="Exception type" />
      </FormSection>
      <FormSection title="Approval levels" description="Sequences run from the first stage up to the level that covers the amount. A committee stage needs a quorum of at least two.">
        {levels.fields.map((field, index) => (
          <Stack key={field.id} spacing={2} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2 }}>
            <TokenField name={`levels.${index}.stage`} control={form.control} label="Stage" options={APPROVAL_STAGES} allowEmpty={false} />
            <RhfTextField name={`levels.${index}.sequence`} control={form.control} label="Sequence" />
            <RhfTextField name={`levels.${index}.roleCode`} control={form.control} label="Role code" />
            <RhfTextField name={`levels.${index}.minAmount`} control={form.control} label="Minimum amount" />
            <RhfTextField name={`levels.${index}.maxAmount`} control={form.control} label="Maximum amount" />
            <RhfTextField name={`levels.${index}.quorum`} control={form.control} label="Quorum" />
            <RhfTextField name={`levels.${index}.expiryHours`} control={form.control} label="Expiry hours" />
            <FlagField name={`levels.${index}.manualRequired`} control={form.control} label="Manual decision required" />
            <FlagField name={`levels.${index}.automated`} control={form.control} label="Automated when the gates are clear" />
            <FlagField name={`levels.${index}.escalateOnExpiry`} control={form.control} label="Escalate to the next stage when this one expires" />
            <Button type="button" onClick={() => levels.remove(index)} disabled={levels.fields.length === 1}>
              Remove level
            </Button>
          </Stack>
        ))}
        <Button
          type="button"
          onClick={() => levels.append({ ...emptyLevel(), sequence: String(levels.fields.length + 1) })}
        >
          Add level
        </Button>
      </FormSection>
      <FormActions submitLabel={submitLabel} loading={form.formState.isSubmitting} />
    </Stack>
  )
}

function TokenField({
  name,
  control,
  label,
  options,
  allowEmpty = true,
}: {
  name: FieldPath<MatrixFormValues>
  control: Control<MatrixFormValues>
  label: string
  options: readonly string[]
  allowEmpty?: boolean
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          select
          label={label}
          name={field.name}
          value={typeof field.value === 'string' ? field.value : ''}
          onChange={field.onChange}
          onBlur={field.onBlur}
          inputRef={field.ref}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
        >
          {allowEmpty ? <MenuItem value="">Any</MenuItem> : null}
          {options.map((option) => (
            <MenuItem key={option} value={option}>
              {stageLabel(option)}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  )
}

function FlagField({
  name,
  control,
  label,
}: {
  name: FieldPath<MatrixFormValues>
  control: Control<MatrixFormValues>
  label: string
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <FormControlLabel
          control={<Checkbox checked={field.value === true} onChange={(_, checked) => field.onChange(checked)} />}
          label={label}
        />
      )}
    />
  )
}
