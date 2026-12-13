import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button, Checkbox, FormControlLabel, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useMemo, useState } from 'react'
import { Controller, useFieldArray, useForm, useWatch, type Control, type FieldPath, type UseFormSetValue } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { formErrorMessage } from '../../../utils/forms'
import { collectErrorMessages, formPreviewFacts, PLATFORM_CURRENCY } from '../display'
import { applyProductFieldErrors } from '../formErrors'
import {
  CATEGORIES,
  DAY_COUNTS,
  EARLY_REPAYMENT_RULES,
  FEE_CALCULATIONS,
  FEE_TYPES,
  INTEREST_METHODS,
  INTEREST_PERIODS,
  PENALTY_BASES,
  REPAYMENT_FREQUENCIES,
  ROUNDING_METHODS,
  SEGMENTS,
  TENURE_UNITS,
  type Option,
} from '../labels'
import { productFormSchema, type ProductFormValues } from '../schemas'
import type { ProductSection } from '../sections'
import { shows } from '../sections'
import { ProductFacts } from './ProductFacts'

type ProductTermsFormProps = {
  mode: 'create' | 'update' | 'open'
  section: ProductSection
  initialValues: ProductFormValues
  submitLabel: string
  onSave: (values: ProductFormValues) => Promise<void>
}

type FormControl = Control<ProductFormValues>
type SetValue = UseFormSetValue<ProductFormValues>

function TextInput({
  name,
  control,
  label,
  disabled = false,
}: {
  name: FieldPath<ProductFormValues>
  control: FormControl
  label: string
  disabled?: boolean
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          value={field.value ?? ''}
          label={label}
          disabled={disabled}
          fullWidth
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
        />
      )}
    />
  )
}

function SelectInput({
  name,
  control,
  label,
  options,
  disabled = false,
  onPick,
}: {
  name: FieldPath<ProductFormValues>
  control: FormControl
  label: string
  options: readonly Option[]
  disabled?: boolean
  onPick?: (value: string) => void
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          value={typeof field.value === 'string' ? field.value : ''}
          select
          label={label}
          disabled={disabled}
          fullWidth
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
          onChange={(event) => {
            field.onChange(event.target.value)
            onPick?.(event.target.value)
          }}
        >
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  )
}

function SwitchInput({
  name,
  control,
  label,
  onToggle,
}: {
  name: FieldPath<ProductFormValues>
  control: FormControl
  label: string
  onToggle?: (checked: boolean) => void
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <FormControlLabel
          control={
            <Checkbox
              checked={Boolean(field.value)}
              onChange={(_event, checked) => {
                field.onChange(checked)
                onToggle?.(checked)
              }}
            />
          }
          label={label}
        />
      )}
    />
  )
}

function blankFee(feeType: 'PROCESSING' | 'MANAGEMENT', name: string, calculation: 'FLAT_AMOUNT' | 'PERCENTAGE') {
  return { feeType, name, calculation, amount: '', rate: '' }
}

export function ProductTermsForm({ mode, section, initialValues, submitLabel, onSave }: ProductTermsFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const schema = useMemo(() => productFormSchema(mode), [mode])
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
  })
  const fees = useFieldArray({ control: form.control, name: 'fees' })
  const documents = useFieldArray({ control: form.control, name: 'documents' })
  const eligibility = useFieldArray({ control: form.control, name: 'eligibilityRules' })
  const collateral = useFieldArray({ control: form.control, name: 'collateralRules' })
  const approvals = useFieldArray({ control: form.control, name: 'approvalRules' })
  const watched = useWatch({ control: form.control })
  const messages = collectErrorMessages(form.formState.errors)
  const setValue: SetValue = form.setValue

  return (
    <Stack component="form" spacing={2} noValidate sx={{ maxWidth: 880 }} onSubmit={form.handleSubmit(async (values) => {
      setFormError(null)
      try {
        await onSave(values)
      } catch (error) {
        applyProductFieldErrors(error, form.setError)
        setFormError(formErrorMessage(error, 'The product could not be saved'))
      }
    })}>
      {formError ? <Alert severity="error">{formError}</Alert> : null}
      {section !== 'all' && form.formState.submitCount > 0 && messages.length > 0 ? (
        <Alert severity="error">{messages.join(' ')}</Alert>
      ) : null}
      {mode === 'open' ? (
        <Alert severity="info">
          This opens the next draft. The version already in force, and every loan booked on it, stays unchanged until this draft is approved and activated.
        </Alert>
      ) : null}
      {mode === 'update' && initialValues.productName ? (
        <Alert severity="info">
          Saving changes the open draft only. Historical versions remain as they were when loans were booked.
        </Alert>
      ) : null}
      {mode === 'open' ? <TextInput name="changeReason" control={form.control} label="Reason for this version" /> : null}

      {section === 'all' ? (
        <FormSection title="Product" description="The product code and classification stay fixed after the draft is created. Amounts use naira, to two decimal places.">
          <TextInput name="productCode" control={form.control} label="Product code" disabled={mode !== 'create'} />
          <SelectInput
            name="category"
            control={form.control}
            label="Classification"
            options={CATEGORIES}
            disabled={mode !== 'create'}
            onPick={(value) => {
              if (value === 'UNSECURED') {
                collateral.replace([])
              }
            }}
          />
          <TextInput name="productName" control={form.control} label="Product name" />
          <TextInput name="description" control={form.control} label="Description" />
          <Typography color="text.secondary">Currency {PLATFORM_CURRENCY}</Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextInput name="minimumAmount" control={form.control} label="Minimum loan amount" />
            <TextInput name="maximumAmount" control={form.control} label="Maximum loan amount" />
          </Stack>
        </FormSection>
      ) : null}

      {shows(section, 'eligibility') ? (
        <FormSection
          title="Eligibility"
          description="Individual and SME eligibility is the customer segment. This product is available at every branch. Staff still only see customers in their assigned branches."
        >
          <SelectInput name="customerSegment" control={form.control} label="Eligible customers" options={SEGMENTS} />
          <SwitchInput
            name="creditBureauRequired"
            control={form.control}
            label="Credit bureau check required"
            onToggle={(checked) => {
              if (!checked) {
                setValue('minimumBureauScore', '')
              }
            }}
          />
          <TextInput name="minimumBureauScore" control={form.control} label="Minimum bureau score" />
          <Stack spacing={1.5}>
            <Typography variant="subtitle1">Eligibility rules</Typography>
            {eligibility.fields.map((field, index) => (
              <Stack key={field.id} spacing={1.5} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2 }}>
                <TextInput name={`eligibilityRules.${index}.ruleCode`} control={form.control} label="Rule code" />
                <TextInput name={`eligibilityRules.${index}.description`} control={form.control} label="Description" />
                <Button type="button" onClick={() => eligibility.remove(index)}>Remove rule</Button>
              </Stack>
            ))}
            <Button type="button" variant="outlined" onClick={() => eligibility.append({ ruleCode: '', description: '' })}>
              Add eligibility rule
            </Button>
          </Stack>
          <Stack spacing={1.5}>
            <Typography variant="subtitle1">Required documents</Typography>
            {documents.fields.map((field, index) => (
              <Stack key={field.id} spacing={1.5} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2 }}>
                <TextInput name={`documents.${index}.documentCode`} control={form.control} label="Document code" />
                <TextInput name={`documents.${index}.documentName`} control={form.control} label="Document name" />
                <SwitchInput name={`documents.${index}.required`} control={form.control} label="Required" />
                <Button type="button" onClick={() => documents.remove(index)}>Remove document</Button>
              </Stack>
            ))}
            <Button type="button" variant="outlined" onClick={() => documents.append({ documentCode: '', documentName: '', required: true })}>
              Add document
            </Button>
          </Stack>
        </FormSection>
      ) : null}

      {shows(section, 'interest') ? (
        <FormSection title="Interest" description="Flat and reducing balance are the interest methods the product service accepts.">
          <SelectInput name="interestMethod" control={form.control} label="Interest calculation method" options={INTEREST_METHODS} />
          <TextInput name="interestRate" control={form.control} label="Interest rate" />
          <SelectInput name="interestPeriod" control={form.control} label="Interest period" options={INTEREST_PERIODS} />
          <SelectInput name="dayCountConvention" control={form.control} label="Day count" options={DAY_COUNTS} />
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextInput name="roundingPrecision" control={form.control} label="Rounding precision" />
            <SelectInput name="roundingMethod" control={form.control} label="Rounding method" options={ROUNDING_METHODS} />
          </Stack>
        </FormSection>
      ) : null}

      {shows(section, 'fees') ? (
        <FormSection
          title="Fees and late payment"
          description="Processing, management, and insurance fees are stored as product fees. Insurance uses the management or processing type. Late payment is the penalty."
        >
          {fees.fields.map((field, index) => (
            <Stack key={field.id} spacing={1.5} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2 }}>
              <SelectInput name={`fees.${index}.feeType`} control={form.control} label="Fee type" options={FEE_TYPES} />
              <TextInput name={`fees.${index}.name`} control={form.control} label="Fee name" />
              <SelectInput
                name={`fees.${index}.calculation`}
                control={form.control}
                label="Calculation"
                options={FEE_CALCULATIONS}
                onPick={(value) => {
                  if (value === 'FLAT_AMOUNT') {
                    setValue(`fees.${index}.rate`, '')
                  } else {
                    setValue(`fees.${index}.amount`, '')
                  }
                }}
              />
              <TextInput name={`fees.${index}.amount`} control={form.control} label="Amount" />
              <TextInput name={`fees.${index}.rate`} control={form.control} label="Rate" />
              <Button type="button" onClick={() => fees.remove(index)}>Remove fee</Button>
            </Stack>
          ))}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <Button type="button" variant="outlined" onClick={() => fees.append(blankFee('PROCESSING', 'Processing fee', 'FLAT_AMOUNT'))}>
              Add processing fee
            </Button>
            <Button type="button" variant="outlined" onClick={() => fees.append(blankFee('MANAGEMENT', 'Management fee', 'FLAT_AMOUNT'))}>
              Add management fee
            </Button>
            <Button type="button" variant="outlined" onClick={() => fees.append(blankFee('MANAGEMENT', 'Insurance', 'PERCENTAGE'))}>
              Add insurance fee
            </Button>
          </Stack>
          <SelectInput
            name="penaltyBasis"
            control={form.control}
            label="Late payment penalty"
            options={PENALTY_BASES}
            onPick={(value) => {
              if (value === 'NONE' || value === 'FLAT_AMOUNT') {
                setValue('penaltyRate', '')
              }
              if (value !== 'FLAT_AMOUNT') {
                setValue('penaltyAmount', '')
              }
            }}
          />
          <TextInput name="penaltyAmount" control={form.control} label="Penalty amount" />
          <TextInput name="penaltyRate" control={form.control} label="Penalty rate" />
          <TextInput name="penaltyGraceDays" control={form.control} label="Penalty grace period in days" />
        </FormSection>
      ) : null}

      {shows(section, 'repayment') ? (
        <FormSection title="Repayment" description="Tenor, grace period, and how often the customer repays.">
          {section !== 'all' ? (
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <TextInput name="minimumAmount" control={form.control} label="Minimum loan amount" />
              <TextInput name="maximumAmount" control={form.control} label="Maximum loan amount" />
            </Stack>
          ) : null}
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextInput name="minimumTenure" control={form.control} label="Minimum tenor" />
            <TextInput name="maximumTenure" control={form.control} label="Maximum tenor" />
          </Stack>
          <SelectInput name="tenureUnit" control={form.control} label="Tenor unit" options={TENURE_UNITS} />
          <SelectInput name="repaymentFrequency" control={form.control} label="Repayment frequency" options={REPAYMENT_FREQUENCIES} />
          <TextInput name="gracePeriodDays" control={form.control} label="Grace period in days" />
          <SelectInput
            name="earlyRepaymentRule"
            control={form.control}
            label="Early repayment"
            options={EARLY_REPAYMENT_RULES}
            onPick={(value) => {
              if (value !== 'ALLOWED_WITH_FEE') {
                setValue('earlyRepaymentFeeRate', '')
              }
            }}
          />
          <TextInput name="earlyRepaymentFeeRate" control={form.control} label="Early repayment fee rate" />
        </FormSection>
      ) : null}

      {shows(section, 'collateral') ? (
        <FormSection
          title="Collateral and guarantors"
          description="A secured product needs one mandatory collateral rule. An unsecured product has none. Coverage is a percent of the loan."
        >
          <Typography color="text.secondary">Classification {watched.category || 'Not supplied'}</Typography>
          {collateral.fields.map((field, index) => (
            <Stack key={field.id} spacing={1.5} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2 }}>
              <TextInput name={`collateralRules.${index}.collateralType`} control={form.control} label="Collateral type" />
              <TextInput name={`collateralRules.${index}.description`} control={form.control} label="Description" />
              <SwitchInput name={`collateralRules.${index}.mandatory`} control={form.control} label="Mandatory" />
              <TextInput name={`collateralRules.${index}.minimumCoveragePercent`} control={form.control} label="Minimum coverage percent" />
              <Button type="button" onClick={() => collateral.remove(index)}>Remove collateral rule</Button>
            </Stack>
          ))}
          <Button
            type="button"
            variant="outlined"
            onClick={() => collateral.append({ collateralType: '', description: '', mandatory: true, minimumCoveragePercent: '' })}
            disabled={watched.category === 'UNSECURED'}
          >
            Add collateral rule
          </Button>
          <SwitchInput
            name="guarantorRequired"
            control={form.control}
            label="Guarantor required"
            onToggle={(checked) => {
              setValue('minimumGuarantors', checked ? '1' : '0')
            }}
          />
          <TextInput name="minimumGuarantors" control={form.control} label="Minimum guarantors" />
          <TextInput name="guarantorNotes" control={form.control} label="Guarantor notes" />
        </FormSection>
      ) : null}

      {section === 'all' ? (
        <FormSection title="Loan approval steps" description="Optional steps the product requires before a loan can be booked. These are separate from product approval.">
          {approvals.fields.map((field, index) => (
            <Stack key={field.id} spacing={1.5} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2 }}>
              <TextInput name={`approvalRules.${index}.stepOrder`} control={form.control} label="Step order" />
              <TextInput name={`approvalRules.${index}.roleCode`} control={form.control} label="Role code" />
              <TextInput name={`approvalRules.${index}.description`} control={form.control} label="Description" />
              <Button type="button" onClick={() => approvals.remove(index)}>Remove step</Button>
            </Stack>
          ))}
          <Button
            type="button"
            variant="outlined"
            onClick={() => approvals.append({ stepOrder: String(approvals.fields.length + 1), roleCode: '', description: '' })}
          >
            Add approval step
          </Button>
        </FormSection>
      ) : null}

      <FormSection title="Preview" description="This is the configuration that will be saved. It does not change a version that is already in force.">
        <ProductFacts facts={formPreviewFacts(watched)} group="product-preview" />
      </FormSection>
      <FormActions submitLabel={submitLabel} loading={form.formState.isSubmitting} />
    </Stack>
  )
}
