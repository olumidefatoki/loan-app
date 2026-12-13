import { Alert, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FormActions } from '../../../components/forms/FormActions'
import { FormSection } from '../../../components/forms/FormSection'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { AssessmentSection } from '../components/AssessmentSection'
import { BackendResultNotice } from '../components/BackendResultNotice'
import { CommentsList } from '../components/CommentsList'
import { SourceBadge } from '../components/SourceBadge'
import { isAnalystRecommendation, textOr } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'
import {
  commentSchema,
  exceptionDecisionSchema,
  recommendationSchema,
  type CommentValues,
  type ExceptionDecisionValues,
  type RecommendationValues,
} from '../schemas'
import { addAssessmentComment, submitRecommendation } from '../services/creditApi'

const RECOMMENDATION_OPTIONS = [
  { value: 'APPROVE', label: 'Recommend approval' },
  { value: 'REJECT', label: 'Recommend rejection' },
  { value: 'REFER', label: 'Refer for manual review' },
  { value: 'REQUEST_INFORMATION', label: 'Request more information' },
] as const

export function AnalystDecisionPage() {
  const { assessment, report, canRun, actorId, refresh } = useAssessmentWorkspace()
  const commentForm = useForm<CommentValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { comment: '' },
  })
  const recommendationForm = useForm<RecommendationValues>({
    resolver: zodResolver(recommendationSchema),
    defaultValues: { recommendation: '', justification: '' },
  })
  const exceptionForm = useForm<ExceptionDecisionValues>({
    resolver: zodResolver(exceptionDecisionSchema),
    defaultValues: { justification: '' },
  })

  const commentMutation = useMutation({
    mutationFn: (comment: string) => addAssessmentComment(assessment.id ?? '', comment),
    onSuccess: () => {
      commentForm.reset({ comment: '' })
      refresh()
    },
  })
  const recommendationMutation = useMutation({
    mutationFn: (values: RecommendationValues) => {
      if (!isAnalystRecommendation(values.recommendation)) {
        return Promise.reject(new Error('Choose a recommendation'))
      }
      return submitRecommendation(assessment.id ?? '', {
        recommendation: values.recommendation,
        justification: values.justification,
      })
    },
    onSuccess: () => {
      recommendationForm.reset({ recommendation: '', justification: '' })
      refresh()
    },
  })
  const exceptionMutation = useMutation({
    mutationFn: (input: { exceptionId: string; justification: string }) =>
      submitRecommendation(assessment.id ?? '', {
        recommendation: 'APPROVE',
        justification: input.justification,
        exceptionId: input.exceptionId,
      }),
    onSuccess: () => {
      exceptionForm.reset({ justification: '' })
      refresh()
    },
  })

  const pending = (report.exceptions ?? []).filter((item) => item.status === 'PENDING' && item.id)

  async function onComment(values: CommentValues) {
    try {
      await commentMutation.mutateAsync(values.comment)
    } catch (error) {
      applyApiFieldErrors(error, commentForm.setError)
      commentForm.setError('root', { message: formErrorMessage(error, 'The comment could not be saved') })
    }
  }

  async function onRecommendation(values: RecommendationValues) {
    if (!isAnalystRecommendation(values.recommendation)) {
      recommendationForm.setError('recommendation', { message: 'Choose a recommendation' })
      return
    }
    try {
      await recommendationMutation.mutateAsync(values)
    } catch (error) {
      applyApiFieldErrors(error, recommendationForm.setError)
      recommendationForm.setError('root', { message: formErrorMessage(error, 'The recommendation could not be saved') })
    }
  }

  async function onException(values: ExceptionDecisionValues, exceptionId: string) {
    try {
      await exceptionMutation.mutateAsync({ exceptionId, justification: values.justification })
    } catch (error) {
      applyApiFieldErrors(error, exceptionForm.setError)
      exceptionForm.setError('root', { message: formErrorMessage(error, 'The exception could not be approved') })
    }
  }

  return (
    <AssessmentSection
      title="Credit analyst decision"
      description="Comments and recommendations are stored on the assessment. Approving an exception asks the service to evaluate again."
    >
      <BackendResultNotice />
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <FormSection title="Service decision" description="This outcome was produced by the credit service.">
          <SourceBadge source="automated" />
          {assessment.decision ? <StatusChip status={assessment.decision} /> : <Typography>Not scored</Typography>}
          <Typography>{textOr(assessment.riskCategory, 'Not classified')}</Typography>
        </FormSection>
        <FormSection title="Recorded analyst decision" description="This is the human recommendation, when one has been submitted.">
          <SourceBadge source="analyst" />
          {assessment.analystRecommendation ? (
            <StatusChip status={assessment.analystRecommendation} />
          ) : (
            <Typography>No analyst decision recorded</Typography>
          )}
          <Typography sx={{ whiteSpace: 'pre-wrap' }}>{textOr(assessment.analystJustification, 'No justification recorded')}</Typography>
        </FormSection>
      </Stack>
      <Typography variant="h3" component="h2">
        Comments
      </Typography>
      <CommentsList comments={report.comments} />
      {canRun ? (
        <>
          <FormSection title="Add a comment" description="The comment is appended. Earlier comments stay on the history.">
            <Stack component="form" spacing={2} onSubmit={commentForm.handleSubmit(onComment)} noValidate>
              {commentForm.formState.errors.root?.message ? (
                <Alert severity="error">{commentForm.formState.errors.root.message}</Alert>
              ) : null}
              <Controller
                name="comment"
                control={commentForm.control}
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    label="Comment"
                    multiline
                    minRows={3}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  />
                )}
              />
              <FormActions submitLabel="Save comment" loading={commentForm.formState.isSubmitting} />
            </Stack>
          </FormSection>
          <FormSection
            title="Submit a recommendation"
            description="Choose the analyst outcome. Refer sends the application for manual review. The service decision is not replaced by this form."
          >
            {assessment.decision ? null : (
              <Alert severity="warning">Evaluate the assessment before submitting a recommendation.</Alert>
            )}
            <Stack component="form" spacing={2} onSubmit={recommendationForm.handleSubmit(onRecommendation)} noValidate>
              {recommendationForm.formState.errors.root?.message ? (
                <Alert severity="error">{recommendationForm.formState.errors.root.message}</Alert>
              ) : null}
              <Controller
                name="recommendation"
                control={recommendationForm.control}
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    select
                    label="Recommendation"
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  >
                    <MenuItem value="">Choose a recommendation</MenuItem>
                    {RECOMMENDATION_OPTIONS.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
              <Controller
                name="justification"
                control={recommendationForm.control}
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    label="Justification"
                    multiline
                    minRows={3}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message ?? 'At least 10 characters.'}
                  />
                )}
              />
              <FormActions submitLabel="Submit recommendation" loading={recommendationForm.formState.isSubmitting} />
            </Stack>
          </FormSection>
          {pending.map((item) => {
            const ownRequest = actorId != null && item.requestedBy === actorId
            return (
              <FormSection
                key={item.id}
                title={`Policy exception ${textOr(item.ruleCode)}`}
                description="Another officer approves a pending exception. Approval runs a new evaluation on the credit service."
              >
                {ownRequest ? (
                  <Alert severity="info">You requested this exception. Another officer has to approve it.</Alert>
                ) : (
                  <Stack
                    component="form"
                    spacing={2}
                    onSubmit={exceptionForm.handleSubmit((values) => onException(values, item.id ?? ''))}
                    noValidate
                  >
                    {exceptionForm.formState.errors.root?.message ? (
                      <Alert severity="error">{exceptionForm.formState.errors.root.message}</Alert>
                    ) : null}
                    <Controller
                      name="justification"
                      control={exceptionForm.control}
                      render={({ field, fieldState }) => (
                        <TextField
                          {...field}
                          label="Exception decision note"
                          multiline
                          minRows={3}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      )}
                    />
                    <FormActions submitLabel="Approve exception" loading={exceptionForm.formState.isSubmitting} />
                  </Stack>
                )}
              </FormSection>
            )
          })}
        </>
      ) : (
        <Alert severity="info">Your role can review this assessment. Recording comments and recommendations requires permission to run credit assessment.</Alert>
      )}
    </AssessmentSection>
  )
}
