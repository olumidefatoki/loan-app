import { Alert, Button, Stack, Step, StepButton, Stepper, Typography } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FormProvider, useForm, type Path } from 'react-hook-form'
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { isUuid } from '../../../utils/ids'
import { getCustomer } from '../../customers/services'
import type { LoanProductSummary } from '../../loan-products/types'
import { getLoanProduct, listProductsForNewApplications } from '../../loan-products/services'
import { applicationErrorText, applyApplicationFieldErrors } from '../formErrors'
import { CustomerStep } from '../components/CustomerStep'
import { DocumentStep } from '../components/DocumentStep'
import { FinancialStep } from '../components/FinancialStep'
import { ProductStep } from '../components/ProductStep'
import { PurposeStep } from '../components/PurposeStep'
import { QueryState } from '../components/QueryState'
import { RepaymentStep } from '../components/RepaymentStep'
import { ReviewStep } from '../components/ReviewStep'
import { SubmitStep } from '../components/SubmitStep'
import { TermsStep } from '../components/TermsStep'
import { WIZARD_STEPS, type WizardStepId } from '../labels'
import { applicationToForm, createDraftPayload, emptyApplicationForm, payloadForStep } from '../payload'
import {
  createApplication,
  getLoanApplication,
  getMyCustomer,
  listApplicationDocuments,
  submitApplication,
  updateApplication,
  uploadApplicationDocument,
} from '../services'
import type { Applicant, ApplicationFormValues, ApplicationPortal, LoanApplication } from '../types'
import { collectStepIssues, reviewIssues, stepTitle } from '../validation'
import {
  applicationIsEditable,
  applicationPath,
  constraintsFrom,
  createSubmissionGuard,
  customerApplicationBlockers,
  productFitsCustomer,
  progressOf,
  toApplicant,
} from '../workflow'

type ApplicationWizardPageProps = {
  portal: ApplicationPortal
}

function parseStep(value: string | null): number | null {
  if (value == null || !/^\d+$/.test(value)) {
    return null
  }
  const index = Number(value)
  return index >= 0 && index < WIZARD_STEPS.length ? index : null
}

export function ApplicationWizardPage({ portal }: ApplicationWizardPageProps) {
  const { applicationId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const id = applicationId && isUuid(applicationId) ? applicationId : null
  const invalidId = Boolean(applicationId) && !id
  const form = useForm<ApplicationFormValues>({ defaultValues: emptyApplicationForm() })
  const [pickedCustomer, setPickedCustomer] = useState<Applicant | null>(null)
  const [pickedProductId, setPickedProductId] = useState<string | null>(null)
  const [banner, setBanner] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [uploadingCode, setUploadingCode] = useState<string | null>(null)
  const [step, setStep] = useState(() => parseStep(searchParams.get('step')) ?? 0)
  const [positioned, setPositioned] = useState(() => !id || searchParams.has('step'))
  const loadedId = useRef<string | null>(null)
  const guard = useRef(createSubmissionGuard())

  const applicationQuery = useQuery({
    queryKey: ['loan-application', id],
    queryFn: () => getLoanApplication(id ?? ''),
    enabled: id != null,
  })
  const application = applicationQuery.data ?? null
  const customerQuery = useQuery({
    queryKey: ['loan-application-applicant', portal, application?.customerId ?? 'self'],
    queryFn: () => (portal === 'CUSTOMER' ? getMyCustomer() : getCustomer(application?.customerId ?? '')),
    enabled: portal === 'CUSTOMER' || Boolean(application?.customerId),
  })
  const applicant = pickedCustomer ?? (customerQuery.data ? toApplicant(customerQuery.data) : null)
  const productId = application?.productId ?? pickedProductId
  const productsQuery = useQuery({
    queryKey: ['loan-application-products', applicant?.customerType ?? ''],
    queryFn: async () => {
      const page = await listProductsForNewApplications({ page: 0, size: 100 })
      return (page.items ?? []).filter((item) => productFitsCustomer(item.customerSegment, applicant?.customerType))
    },
    enabled: Boolean(applicant) && application == null,
  })
  const productQuery = useQuery({
    queryKey: ['loan-product', productId],
    queryFn: () => getLoanProduct(productId ?? ''),
    enabled: Boolean(productId),
  })
  const documentsQuery = useQuery({
    queryKey: ['loan-application-documents', id],
    queryFn: () => listApplicationDocuments(id ?? ''),
    enabled: id != null,
  })
  const constraints = useMemo(
    () => constraintsFrom(productQuery.data, applicant?.customerType ?? application?.customerSegment),
    [productQuery.data, applicant, application?.customerSegment],
  )
  const title = stepTitle(step, constraints.segment)
  useDocumentTitle(title)

  useEffect(() => {
    if (!application?.id || loadedId.current === application.id) {
      return
    }
    loadedId.current = application.id
    form.reset(applicationToForm(application))
  }, [application, form])

  useEffect(() => {
    const frequency = productQuery.data?.currentVersion?.repaymentFrequency
    if (frequency && form.getValues('repaymentFrequency') === '') {
      form.setValue('repaymentFrequency', frequency)
    }
  }, [productQuery.data, form])

  useEffect(() => {
    if (!application || positioned) {
      return
    }
    setStep(progressOf(application))
    setPositioned(true)
  }, [application, positioned])

  function move(next: number) {
    setStep(next)
    const params = new URLSearchParams(searchParams)
    params.set('step', String(next))
    setSearchParams(params, { replace: true })
  }

  function adopt(saved: LoanApplication) {
    if (saved.id) {
      queryClient.setQueryData(['loan-application', saved.id], saved)
      loadedId.current = saved.id
    }
    form.reset(applicationToForm(saved))
  }

  function showIssues(issues: { path: string; message: string }[]) {
    form.clearErrors()
    for (const issue of issues) {
      if (issue.path) {
        form.setError(issue.path as Path<ApplicationFormValues>, { message: issue.message })
      }
    }
    setBanner(issues[0]?.message ?? null)
  }

  async function persist(stepId: WizardStepId, mode: 'draft' | 'continue'): Promise<boolean> {
    if (!application?.id) {
      return false
    }
    if (stepId === 'repayment' && form.getValues('repaymentFrequency') === '' && constraints.repaymentFrequency) {
      form.setValue('repaymentFrequency', constraints.repaymentFrequency)
    }
    const issues = collectStepIssues(stepId, form.getValues(), constraints, mode)
    if (issues.length > 0) {
      showIssues(issues)
      return false
    }
    const body = payloadForStep(stepId, form.getValues(), constraints)
    if (!body) {
      return true
    }
    const saved = await updateApplication(application.id, body)
    adopt(saved)
    return true
  }

  async function createDraft(nextStep: number) {
    if (!applicant || !pickedProductId) {
      setBanner('Select a loan product.')
      return
    }
    const blockers = customerApplicationBlockers(applicant)
    if (blockers.length > 0) {
      setBanner(blockers[0] ?? 'This customer cannot apply.')
      return
    }
    const created = await createApplication(
      createDraftPayload({
        customerId: portal === 'STAFF' ? applicant.id : undefined,
        productId: pickedProductId,
      }),
    )
    if (created.id) {
      queryClient.setQueryData(['loan-application', created.id], created)
    }
    void queryClient.invalidateQueries({ queryKey: ['loan-applications'] })
    navigate(`${applicationPath(portal, created.id ?? '', 'edit')}?step=${nextStep}`, { replace: true })
  }

  async function run(action: () => Promise<void>) {
    setSaving(true)
    setBanner(null)
    try {
      await action()
    } catch (error) {
      applyApplicationFieldErrors(error, form.setError)
      setBanner(applicationErrorText(error, 'The draft could not be saved.'))
    } finally {
      setSaving(false)
    }
  }

  async function saveDraft() {
    const current = WIZARD_STEPS[step]?.id
    if (current === 'product' && !application) {
      await run(() => createDraft(1))
      return
    }
    if (current === 'terms' || current === 'financials' || current === 'purpose' || current === 'repayment') {
      await run(async () => {
        await persist(current, 'draft')
      })
    }
  }

  async function continueStep() {
    const current = WIZARD_STEPS[step]?.id
    if (!current) {
      return
    }
    setBanner(null)
    if (current === 'customer') {
      if (!applicant) {
        setBanner('Select a customer.')
        return
      }
      const blockers = customerApplicationBlockers(applicant)
      if (blockers.length > 0) {
        setBanner(blockers[0] ?? 'This customer cannot apply.')
        return
      }
      move(1)
      return
    }
    if (current === 'product') {
      if (application) {
        move(2)
        return
      }
      await run(() => createDraft(2))
      return
    }
    if (current === 'terms' || current === 'financials' || current === 'purpose' || current === 'repayment') {
      await run(async () => {
        const saved = await persist(current, 'continue')
        if (saved) {
          move(step + 1)
        }
      })
      return
    }
    if (current === 'documents') {
      const documentGaps = (application?.documents ?? []).filter((document) => document.required && !document.uploaded)
      if (documentGaps.length > 0) {
        setBanner(documentGaps.map((document) => `${document.documentName || document.documentCode} is required`).join(' '))
        return
      }
      move(step + 1)
      return
    }
    if (current === 'review') {
      const blockers = reviewIssues(form.getValues(), constraints, application?.documents)
      if (blockers.length > 0) {
        setBanner(blockers[0] ?? 'Complete the application before submitting.')
        return
      }
      move(step + 1)
    }
  }

  async function submit() {
    if (!application?.id) {
      return
    }
    const blockers = reviewIssues(form.getValues(), constraints, application.documents)
    if (blockers.length > 0) {
      setBanner(blockers[0] ?? 'Complete the application before submitting.')
      return
    }
    if (!guard.current.tryBegin()) {
      return
    }
    setSubmitting(true)
    setBanner(null)
    try {
      const saved = await submitApplication(application.id)
      adopt(saved)
      void queryClient.invalidateQueries({ queryKey: ['loan-applications'] })
      navigate(applicationPath(portal, application.id))
    } catch (error) {
      guard.current.release()
      setSubmitting(false)
      setBanner(applicationErrorText(error, 'The application could not be submitted.'))
    }
  }

  if (invalidId) {
    return <ErrorState title="Application not found" message="The application id is not valid." />
  }
  if (applicationQuery.isLoading || (portal === 'CUSTOMER' && !application && customerQuery.isLoading)) {
    return <QueryState isLoading error={null} loadingLabel="Loading the application">{null}</QueryState>
  }
  if (applicationQuery.error) {
    return (
      <QueryState isLoading={false} error={applicationQuery.error} onRetry={() => void applicationQuery.refetch()} loadingLabel="Loading the application">
        {null}
      </QueryState>
    )
  }
  if (portal === 'CUSTOMER' && customerQuery.error && !applicant) {
    return (
      <QueryState isLoading={false} error={customerQuery.error} onRetry={() => void customerQuery.refetch()} loadingLabel="Loading your profile">
        {null}
      </QueryState>
    )
  }
  if (id && !positioned) {
    return <QueryState isLoading error={null} loadingLabel="Loading the application">{null}</QueryState>
  }
  if (application && !applicationIsEditable(application.status, application.correctionOpen)) {
    return (
      <Alert severity="info">
        This application is {application.status} and can no longer be edited. The status shown is the one recorded by the bank.{' '}
        <RouterLink to={applicationPath(portal, application.id ?? '')}>View the application</RouterLink>
      </Alert>
    )
  }

  const dataStep = WIZARD_STEPS[step]?.id
  const canSaveDraft = (dataStep === 'product' && !application) || dataStep === 'terms' || dataStep === 'financials' || dataStep === 'purpose' || dataStep === 'repayment'
  const values = form.watch()
  const blockers = application ? reviewIssues(values, constraints, application.documents) : []
  const lockedProduct = application
    ? [
        {
          id: application.productId,
          productCode: application.productCode,
          productName: application.productName ?? productQuery.data?.currentVersion?.productName,
          category: productQuery.data?.category,
          customerSegment: productQuery.data?.currentVersion?.customerSegment ?? application.customerSegment,
          currencyCode: application.currencyCode,
          minimumAmount: productQuery.data?.currentVersion?.minimumAmount,
          maximumAmount: productQuery.data?.currentVersion?.maximumAmount,
        } satisfies LoanProductSummary,
      ]
    : (productsQuery.data ?? [])

  const body = (
    <FormProvider {...form}>
      <Stack spacing={3}>
        <Stepper nonLinear activeStep={step} alternativeLabel>
          {WIZARD_STEPS.map((item, index) => (
            <Step key={item.id} completed={application ? index < progressOf(application) : index < step}>
              <StepButton onClick={() => move(index)} disabled={!application && index > 1}>
                {item.label}
              </StepButton>
            </Step>
          ))}
        </Stepper>
        <Typography variant="h3" component="h2">
          {title}
        </Typography>
        {banner ? <Alert severity="warning">{banner}</Alert> : null}
        {dataStep === 'customer' ? (
          <CustomerStep portal={portal} applicant={applicant} locked={Boolean(application)} onSelect={setPickedCustomer} />
        ) : null}
        {dataStep === 'product' && !applicant ? <Typography>Select a customer before choosing a product.</Typography> : null}
        {dataStep === 'product' && applicant ? (
          <ProductStep
            products={lockedProduct}
            loading={productsQuery.isLoading}
            error={productsQuery.error ? applicationErrorText(productsQuery.error, 'Loan products could not be loaded.') : null}
            selectedId={productId}
            locked={Boolean(application)}
            product={productQuery.data ?? null}
            onSelect={setPickedProductId}
          />
        ) : null}
        {dataStep === 'terms' ? <TermsStep constraints={constraints} /> : null}
        {dataStep === 'financials' ? <FinancialStep constraints={constraints} /> : null}
        {dataStep === 'purpose' ? <PurposeStep /> : null}
        {dataStep === 'repayment' ? (
          <RepaymentStep
            customerId={applicant?.id ?? application?.customerId ?? null}
            constraints={constraints}
            maskedAccount={application?.disbursementAccountMasked ?? null}
          />
        ) : null}
        {dataStep === 'documents' && application ? (
          <DocumentStep
            documents={application.documents}
            files={documentsQuery.data ?? []}
            editable
            uploadingCode={uploadingCode}
            onUpload={async (code, file) => {
              setUploadingCode(code)
              try {
                await uploadApplicationDocument(application.id ?? '', code, file)
                await queryClient.invalidateQueries({ queryKey: ['loan-application', application.id] })
                await queryClient.invalidateQueries({ queryKey: ['loan-application-documents', application.id] })
              } finally {
                setUploadingCode(null)
              }
            }}
          />
        ) : null}
        {dataStep === 'review' && application ? (
          <ReviewStep application={application} values={values} constraints={constraints} blockers={blockers} />
        ) : null}
        {dataStep === 'submit' && application ? (
          <SubmitStep
            reference={application.reference}
            status={application.status}
            blockers={blockers}
            pending={submitting}
            onSubmit={() => void submit()}
          />
        ) : null}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'flex-end' }}>
          {step > 0 ? (
            <Button type="button" onClick={() => move(step - 1)} disabled={saving || submitting}>
              Back
            </Button>
          ) : null}
          {canSaveDraft ? (
            <Button type="button" variant="outlined" onClick={() => void saveDraft()} disabled={saving || submitting}>
              {saving ? 'Saving…' : 'Save draft'}
            </Button>
          ) : null}
          {step < WIZARD_STEPS.length - 1 ? (
            <Button type="button" variant="contained" onClick={() => void continueStep()} disabled={saving || submitting}>
              {dataStep === 'product' && !application ? 'Save draft and continue' : 'Continue'}
            </Button>
          ) : null}
        </Stack>
      </Stack>
    </FormProvider>
  )

  if (id) {
    return body
  }

  return (
    <>
      <PageHeader
        title="Start a loan application"
        description="Save a draft after the product is chosen, then resume it until the bank accepts the submission."
        breadcrumbs={[{ label: 'Applications', to: applicationPath(portal) }, { label: 'New application' }]}
      />
      {body}
    </>
  )
}
