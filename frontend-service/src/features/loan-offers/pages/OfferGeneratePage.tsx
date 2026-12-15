import { Alert, Checkbox, FormControlLabel, Stack } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { RhfTextField } from '../../../components/forms/RhfTextField'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { hasPermission } from '../../../utils/permissions'
import { useAuth } from '../../authentication/hooks/useAuth'
import { offersHome } from '../access'
import { generateBody } from '../payload'
import { generateSchema, type GenerateValues } from '../schemas'
import { generateOffer } from '../services/offerApi'

export function OfferGeneratePage() {
  useDocumentTitle('Generate offer')
  const { user } = useAuth()
  const navigate = useNavigate()
  const canManage = hasPermission(user?.permissions, 'LOAN_OFFER_MANAGE')
  const [error, setError] = useState<string | null>(null)
  const form = useForm<GenerateValues>({
    resolver: zodResolver(generateSchema),
    defaultValues: { applicationId: '', principal: '', disbursementDate: '', expiresOn: '', issue: true },
  })

  async function onSubmit(values: GenerateValues) {
    setError(null)
    try {
      const offer = await generateOffer(values.applicationId.trim(), generateBody(values))
      if (offer.id) {
        void navigate(`${offersHome('STAFF')}/${offer.id}`)
      }
    } catch (generateError) {
      applyApiFieldErrors(generateError, form.setError)
      setError(formErrorMessage(generateError, 'The offer could not be generated.'))
    }
  }

  return (
    <>
      <PageHeader
        title="Generate offer"
        description="Issues an offer from a finally approved application. Interest, tenor, and fees come from the approved product version."
        breadcrumbs={[{ label: 'Offers', to: offersHome('STAFF') }, { label: 'Generate' }]}
      />
      {!canManage ? (
        <Alert severity="warning">Generating an offer requires permission to manage loan offers.</Alert>
      ) : (
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            void form.handleSubmit(onSubmit)(event)
          }}
        >
          {error ? <Alert severity="error">{error}</Alert> : null}
          <FormSection
            title="Offer terms"
            description="Leave principal and dates empty to use the approved amount, the current date, and the configured expiry."
          >
            <RhfTextField name="applicationId" control={form.control} label="Application id" />
            <RhfTextField name="principal" control={form.control} label="Principal" />
            <RhfTextField name="disbursementDate" control={form.control} label="Disbursement date" type="date" />
            <RhfTextField name="expiresOn" control={form.control} label="Expiry date" type="date" />
            <Controller
              name="issue"
              control={form.control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Checkbox checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />}
                  label="Issue the offer"
                />
              )}
            />
          </FormSection>
          <FormActions submitLabel="Generate offer" loading={form.formState.isSubmitting} />
        </Stack>
      )}
    </>
  )
}
