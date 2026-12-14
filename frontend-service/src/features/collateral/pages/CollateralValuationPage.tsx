import { Alert, Card, CardContent, Stack, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactList } from '../components/FactList'
import { RhfDateField } from '../components/RhfDateField'
import { RhfSelect } from '../components/RhfSelect'
import { moneyText, textOr } from '../display'
import { applyCollateralFieldErrors, collateralErrorText } from '../formErrors'
import { useCollateralWorkspace } from '../hooks/collateral-context'
import { COLLATERAL_TYPES, POLICY_LENDING_RATIO, VALUATION_DECISIONS, VALUATION_KINDS, labelOf } from '../labels'
import { toValuation, toValuationDecision } from '../payload'
import { valuationDecisionSchema, valuationSchema, type ValuationDecisionValues, type ValuationValues } from '../schemas'
import { decideValuation, submitValuation } from '../services/collateralApi'
import type { CollateralType } from '../types'

function isCollateralType(value: string | null): value is CollateralType {
  return COLLATERAL_TYPES.some((option) => option.value === value)
}

export function CollateralValuationPage() {
  useDocumentTitle('Collateral valuation')
  const workspace = useCollateralWorkspace()
  const collateral = workspace.detail.collateral
  const currency = collateral.currencyCode ?? undefined
  const valuations = workspace.detail.valuations ?? []
  const collateralType = isCollateralType(collateral.collateralType) ? collateral.collateralType : 'OTHER'
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [decisionError, setDecisionError] = useState<string | null>(null)
  const [decisionId, setDecisionId] = useState<string | null>(null)
  const form = useForm<ValuationValues>({
    resolver: zodResolver(valuationSchema),
    defaultValues: {
      kind: 'REVALUATION',
      marketValue: '',
      forcedSaleValue: '',
      eligibleLendingValue: '',
      valuationDate: '',
      expiryDate: '',
      valuerName: '',
      valuerReference: '',
      lendingRatio: '',
      collateralType,
    },
  })
  const decisionForm = useForm<ValuationDecisionValues>({
    resolver: zodResolver(valuationDecisionSchema),
    defaultValues: { decision: 'APPROVE', reason: '' },
  })

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        Eligible lending value is the lower of the stated value and market value multiplied by the policy lending ratio, and it cannot exceed forced sale value. The collateral service records that result.
      </Typography>
      {valuations.length === 0 ? <Typography>No valuations are on record.</Typography> : null}
      {valuations.map((valuation) => {
        const ownSubmission = workspace.actorId != null && valuation.submittedBy === workspace.actorId
        const pending = valuation.status === 'PENDING_APPROVAL'
        return (
          <Card key={valuation.id}>
            <CardContent>
              <Stack spacing={2}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography sx={{ fontWeight: 600 }}>{labelOf(valuation.kind)}</Typography>
                  {valuation.status ? <StatusChip status={valuation.status} /> : null}
                </Stack>
                <FactList
                  group={`valuation-${valuation.id}`}
                  figures={[
                    { label: 'Market value', value: moneyText(valuation.marketValue, currency) },
                    { label: 'Forced sale value', value: moneyText(valuation.forcedSaleValue, currency) },
                    { label: 'Lending ratio', value: textOr(valuation.lendingRatio == null ? null : String(valuation.lendingRatio)) },
                    { label: 'Calculated eligible value', value: moneyText(valuation.calculatedEligibleValue, currency) },
                    { label: 'Accepted eligible value', value: moneyText(valuation.acceptedEligibleValue, currency) },
                    { label: 'Valuation date', value: textOr(valuation.valuationDate) },
                    { label: 'Expiry', value: textOr(valuation.expiryDate) },
                    { label: 'Valuation officer', value: textOr(valuation.valuerName) },
                    { label: 'Decision reason', value: textOr(valuation.decisionReason) },
                  ]}
                />
                {pending && workspace.canVerify && ownSubmission ? (
                  <Alert severity="info">The officer who submitted this valuation cannot approve it.</Alert>
                ) : null}
                {pending && workspace.canVerify && !ownSubmission ? (
                  <Stack
                    component="form"
                    spacing={1.5}
                    onSubmit={decisionForm.handleSubmit(async (values) => {
                      setDecisionError(null)
                      setDecisionId(valuation.id)
                      try {
                        await decideValuation(workspace.collateralId, valuation.id, toValuationDecision(values))
                        workspace.refresh()
                        decisionForm.reset({ decision: 'APPROVE', reason: '' })
                      } catch (error) {
                        if (!applyCollateralFieldErrors(error, decisionForm.setError)) {
                          setDecisionError(collateralErrorText(error, 'The valuation decision could not be recorded.'))
                        }
                      } finally {
                        setDecisionId(null)
                      }
                    })}
                  >
                    <RhfSelect name="decision" control={decisionForm.control} label="Decision" options={VALUATION_DECISIONS} />
                    <RhfTextField name="reason" control={decisionForm.control} label="Reason" />
                    {decisionError && decisionId === null ? (
                      <Alert severity="error" role="alert">
                        {decisionError}
                      </Alert>
                    ) : null}
                    <FormActions submitLabel="Record valuation decision" loading={decisionForm.formState.isSubmitting} />
                  </Stack>
                ) : null}
              </Stack>
            </CardContent>
          </Card>
        )
      })}
      {workspace.canManage ? (
        <Stack
          component="form"
          spacing={2}
          onSubmit={form.handleSubmit(async (values) => {
            setSubmitError(null)
            try {
              await submitValuation(workspace.collateralId, toValuation({ ...values, collateralType }))
              workspace.refresh()
              form.reset({ ...values, marketValue: '', forcedSaleValue: '', eligibleLendingValue: '', lendingRatio: '' })
            } catch (error) {
              if (!applyCollateralFieldErrors(error, form.setError)) {
                setSubmitError(collateralErrorText(error, 'The valuation could not be submitted.'))
              }
            }
          })}
        >
          <FormSection
            title="Record a valuation"
            description={`Policy lending ratio for this category is ${POLICY_LENDING_RATIO[collateralType]}. Leave the ratio blank to use it.`}
          >
            <RhfSelect name="kind" control={form.control} label="Valuation kind" options={VALUATION_KINDS} />
            <RhfTextField name="marketValue" control={form.control} label="Market value" inputMode="numeric" />
            <RhfTextField name="forcedSaleValue" control={form.control} label="Forced sale value" inputMode="numeric" />
            <RhfTextField name="eligibleLendingValue" control={form.control} label="Stated eligible value (optional)" inputMode="numeric" />
            <RhfTextField name="lendingRatio" control={form.control} label="Lending ratio (optional)" inputMode="numeric" />
            <RhfDateField name="valuationDate" control={form.control} label="Valuation date" />
            <RhfDateField name="expiryDate" control={form.control} label="Valuation expiry" />
            <RhfTextField name="valuerName" control={form.control} label="Valuation officer" />
            <RhfTextField name="valuerReference" control={form.control} label="Valuer reference" />
          </FormSection>
          {submitError ? (
            <Alert severity="error" role="alert">
              {submitError}
            </Alert>
          ) : null}
          <FormActions submitLabel="Submit valuation" loading={form.formState.isSubmitting} />
        </Stack>
      ) : (
        <Typography color="text.secondary">Submitting a valuation requires permission to manage collateral.</Typography>
      )}
    </Stack>
  )
}
