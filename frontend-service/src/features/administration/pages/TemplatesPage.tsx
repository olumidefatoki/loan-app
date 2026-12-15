import { Alert, Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { redactLongNumbers } from '../../../utils/sensitive'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { useAuth } from '../../authentication/hooks/useAuth'
import { administrationHome, canManageNotifications } from '../access'
import { AccessNotice } from '../components/RequireAdministrationAccess'
import { labelOf } from '../labels'
import { templateSchema, type TemplateValues } from '../schemas'
import { listTemplates, retireTemplate, saveTemplate } from '../services/adminApi'
import { TEMPLATE_CHANNELS, TEMPLATE_EVENTS, type NotificationTemplate } from '../types'

const EMPTY: TemplateValues = { eventType: 'LOAN_OFFER', channel: 'EMAIL', locale: 'en', subject: '', body: '' }

function safeBody(body: string | null): string {
  if (!body) {
    return 'Not supplied'
  }
  return redactLongNumbers(body)
}

export function TemplatesPage() {
  useDocumentTitle('Notification templates')
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<NotificationTemplate | null>(null)
  const [pendingRetire, setPendingRetire] = useState<NotificationTemplate | null>(null)
  const allowed = canManageNotifications(user?.permissions)
  const templates = useQuery({ queryKey: ['notification-templates'], queryFn: () => listTemplates(0, 50), enabled: allowed })
  const form = useForm<TemplateValues>({ resolver: zodResolver(templateSchema), defaultValues: EMPTY })

  if (!allowed) {
    return <AccessNotice message="Notification templates need notification management." />
  }

  return (
    <>
      <PageHeader
        title="Notification templates"
        description="Revising a template keeps the previous version and deactivates it. Retiring deactivates the selected version. Do not put secrets, identity numbers, or API keys in a template."
        breadcrumbs={[{ label: 'Administration', to: administrationHome() }, { label: 'Notification templates' }]}
      />
      <Stack spacing={2}>
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {error ? <Alert severity="error">{error}</Alert> : null}
        {(templates.data?.items ?? []).map((template) => (
          <Stack key={template.id} spacing={0.5}>
            <Typography sx={{ fontWeight: 600 }}>
              {labelOf(template.eventType)} · {labelOf(template.channel)} · version {template.version ?? 'not supplied'} · {template.active ? 'Active' : 'Inactive'}
            </Typography>
            <Typography>{safeBody(template.body)}</Typography>
            <Stack direction="row" spacing={1}>
              <Button
                type="button"
                onClick={() => {
                  const eventType = TEMPLATE_EVENTS.find((item) => item === template.eventType) ?? 'LOAN_OFFER'
                  const channel = TEMPLATE_CHANNELS.find((item) => item === template.channel) ?? 'EMAIL'
                  const body = template.body && /\d{6,}/.test(template.body) ? '' : (template.body ?? '')
                  setEditing(template)
                  form.reset({
                    eventType,
                    channel,
                    locale: template.locale ?? 'en',
                    subject: template.subject ?? '',
                    body,
                  })
                }}
              >
                Revise
              </Button>
              {template.active ? (
                <Button type="button" color="inherit" onClick={() => setPendingRetire(template)}>
                  Retire
                </Button>
              ) : null}
            </Stack>
          </Stack>
        ))}
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            void form.handleSubmit(async (values) => {
              setError(null)
              setNotice(null)
              try {
                await saveTemplate(values, editing?.id)
                form.reset(EMPTY)
                setEditing(null)
                setNotice(editing ? 'A new template version was saved. The previous version stays on record.' : 'The template was created.')
                void queryClient.invalidateQueries({ queryKey: ['notification-templates'] })
              } catch (saveError) {
                if (!applyApiFieldErrors(saveError, form.setError)) {
                  setError(formErrorMessage(saveError, 'The template could not be saved'))
                }
              }
            })(event)
          }}
        >
          <Typography variant="h3" component="h2">{editing ? 'Revise template' : 'New template'}</Typography>
          <Controller name="eventType" control={form.control} render={({ field }) => (
            <TextField {...field} select label="Event" disabled={editing != null}>
              {TEMPLATE_EVENTS.map((item) => <MenuItem key={item} value={item}>{labelOf(item)}</MenuItem>)}
            </TextField>
          )} />
          <Controller name="channel" control={form.control} render={({ field }) => (
            <TextField {...field} select label="Channel" disabled={editing != null}>
              {TEMPLATE_CHANNELS.map((item) => <MenuItem key={item} value={item}>{labelOf(item)}</MenuItem>)}
            </TextField>
          )} />
          <TextField label="Locale" {...form.register('locale')} />
          <TextField label="Subject" {...form.register('subject')} />
          <TextField label="Body" multiline minRows={3} {...form.register('body')} error={Boolean(form.formState.errors.body)} helperText={form.formState.errors.body?.message} />
          <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start' }}>{editing ? 'Save revision' : 'Create template'}</Button>
        </Stack>
      </Stack>
      <ConfirmDialog
        open={pendingRetire != null}
        title="Retire this template?"
        description="Retiring deactivates this version. The text stays on record, and the audit log records the retirement."
        confirmLabel="Retire template"
        onClose={() => setPendingRetire(null)}
        onConfirm={() => {
          if (!pendingRetire) {
            return
          }
          void (async () => {
            try {
              await retireTemplate(pendingRetire.id)
              setNotice('The template was retired.')
              setPendingRetire(null)
              void queryClient.invalidateQueries({ queryKey: ['notification-templates'] })
            } catch (retireError) {
              setPendingRetire(null)
              setError(formErrorMessage(retireError, 'The template could not be retired'))
            }
          })()
        }}
      />
    </>
  )
}
