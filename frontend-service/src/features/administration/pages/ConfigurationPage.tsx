import { Alert, Button, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { formatWhen, textOr } from '../../loan-servicing/display'
import { useAuth } from '../../authentication/hooks/useAuth'
import { administrationHome, canConfigureSystem } from '../access'
import { AccessNotice } from '../components/RequireAdministrationAccess'
import { labelOf } from '../labels'
import { visibleConfigValue } from '../privacy'
import { configSchema, flagSchema, reasonSchema, type ConfigValues, type FlagValues, type ReasonValues } from '../schemas'
import { decideChange, listChanges, listConfigurations, listFlags, removeConfiguration, removeFlag, saveConfiguration, saveFlag } from '../services/adminApi'
import { CHANGE_STATUSES, VALUE_TYPES, type SystemConfiguration } from '../types'

function outcomeMessage(pending: boolean): string {
  return pending
    ? 'This change is waiting for a different administrator to approve it.'
    : 'The change was saved. The administration service recorded the audit event.'
}

export function ConfigurationPage() {
  useDocumentTitle('System configuration')
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<SystemConfiguration | null>(null)
  const [changeStatus, setChangeStatus] = useState('PENDING')
  const [selectedChange, setSelectedChange] = useState<string | null>(null)
  const allowed = canConfigureSystem(user?.permissions)
  const configurations = useQuery({
    queryKey: ['system-configurations'],
    queryFn: () => listConfigurations(0, 50),
    enabled: allowed,
  })
  const changes = useQuery({
    queryKey: ['configuration-changes', changeStatus],
    queryFn: () => listChanges(0, 20, changeStatus || undefined),
    enabled: allowed,
  })
  const flags = useQuery({ queryKey: ['feature-flags'], queryFn: listFlags, enabled: allowed })
  const configForm = useForm<ConfigValues>({
    resolver: zodResolver(configSchema),
    defaultValues: { configKey: '', configValue: '', valueType: 'STRING', description: '', sensitive: false },
  })
  const flagForm = useForm<FlagValues>({
    resolver: zodResolver(flagSchema),
    defaultValues: { flagKey: '', enabled: false, description: '', sensitive: false },
  })
  const reasonForm = useForm<ReasonValues>({ resolver: zodResolver(reasonSchema), defaultValues: { reason: '' } })

  if (!allowed) {
    return <AccessNotice message="System configuration needs the system configuration permission." />
  }

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['system-configurations'] })
    void queryClient.invalidateQueries({ queryKey: ['configuration-changes'] })
    void queryClient.invalidateQueries({ queryKey: ['feature-flags'] })
  }

  const selected = (changes.data?.items ?? []).find((item) => item.id === selectedChange) ?? null
  const ownRequest = Boolean(selected?.requestedBy && selected.requestedBy === user?.id)

  return (
    <>
      <PageHeader
        title="System configuration"
        description="Sensitive settings, integration settings, and notification provider settings stay pending until a different administrator approves them. Secret values are not shown. Passwords, tokens, and identity numbers cannot be stored here."
        breadcrumbs={[{ label: 'Administration', to: administrationHome() }, { label: 'System configuration' }]}
      />
      <Stack spacing={3}>
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {error ? <Alert severity="error">{error}</Alert> : null}
        {configurations.isError ? <Alert severity="error">{formErrorMessage(configurations.error, 'Configuration could not be loaded')}</Alert> : null}
        <Typography variant="h3" component="h2">Settings</Typography>
        {(configurations.data?.items ?? []).map((row) => (
          <Stack key={row.id} direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between' }}>
            <Stack spacing={0.25}>
              <Typography sx={{ fontWeight: 600 }}>{row.key}</Typography>
              <Typography color="text.secondary">
                {labelOf(row.valueType)} · {row.sensitive ? 'Sensitive' : 'Standard'} · {visibleConfigValue(row)}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1}>
              <Button
                type="button"
                onClick={() => {
                  setEditing(row)
                  configForm.reset({
                    configKey: row.key,
                    configValue: row.masked || row.sensitive ? '' : (row.value ?? ''),
                    valueType: (VALUE_TYPES.find((item) => item === row.valueType) ?? 'STRING'),
                    description: row.description ?? '',
                    sensitive: row.sensitive,
                  })
                }}
              >
                Change
              </Button>
              <Button
                type="button"
                color="inherit"
                onClick={() => {
                  void (async () => {
                    setError(null)
                    setNotice(null)
                    try {
                      const result = await removeConfiguration(row.id)
                      setNotice(outcomeMessage(result.pending))
                      refresh()
                    } catch (removeError) {
                      setError(formErrorMessage(removeError, 'The setting could not be removed'))
                    }
                  })()
                }}
              >
                {row.sensitive ? 'Request removal' : 'Remove setting'}
              </Button>
            </Stack>
          </Stack>
        ))}
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            void configForm.handleSubmit(async (values) => {
              setError(null)
              setNotice(null)
              try {
                const result = await saveConfiguration(
                  {
                    configKey: values.configKey,
                    configValue: values.configValue,
                    valueType: values.valueType,
                    description: values.description,
                    sensitive: values.sensitive,
                  },
                  editing?.id,
                )
                configForm.reset({ configKey: '', configValue: '', valueType: 'STRING', description: '', sensitive: false })
                setEditing(null)
                setNotice(outcomeMessage(result.pending))
                refresh()
              } catch (saveError) {
                if (!applyApiFieldErrors(saveError, configForm.setError)) {
                  setError(formErrorMessage(saveError, 'The setting could not be saved'))
                }
              }
            })(event)
          }}
        >
          <Typography variant="h3" component="h2">{editing ? `Change ${editing.key}` : 'Add a setting'}</Typography>
          {editing?.sensitive || editing?.masked ? (
            <Alert severity="info">The current value is hidden. Enter the replacement value. It will not be shown again.</Alert>
          ) : null}
          <TextField label="Key" {...configForm.register('configKey')} error={Boolean(configForm.formState.errors.configKey)} helperText={configForm.formState.errors.configKey?.message} />
          <TextField
            label="Value"
            type={configForm.watch('sensitive') || editing?.sensitive || editing?.masked ? 'password' : 'text'}
            autoComplete="off"
            {...configForm.register('configValue')}
            error={Boolean(configForm.formState.errors.configValue)}
            helperText={configForm.formState.errors.configValue?.message ?? 'Integration and provider settings wait for approval even when they are not marked sensitive.'}
          />
          <Controller
            name="valueType"
            control={configForm.control}
            render={({ field }) => (
              <TextField {...field} select label="Value type">
                {VALUE_TYPES.map((item) => (
                  <MenuItem key={item} value={item}>{item}</MenuItem>
                ))}
              </TextField>
            )}
          />
          <TextField label="Description" {...configForm.register('description')} />
          <Controller
            name="sensitive"
            control={configForm.control}
            render={({ field }) => (
              <FormControlLabel control={<Switch checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />} label="Sensitive, needs a second administrator" />
            )}
          />
          <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start' }}>{editing ? 'Save change' : 'Save setting'}</Button>
        </Stack>
        <Typography variant="h3" component="h2">Change requests</Typography>
        <TextField select label="Change status" value={changeStatus} onChange={(event) => setChangeStatus(event.target.value)} sx={{ maxWidth: 280 }}>
          <MenuItem value="">All statuses</MenuItem>
          {CHANGE_STATUSES.map((item) => (
            <MenuItem key={item} value={item}>{labelOf(item)}</MenuItem>
          ))}
        </TextField>
        {(changes.data?.items ?? []).map((change) => (
          <Stack key={change.id} spacing={0.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography sx={{ fontWeight: 600 }}>{change.targetKey}</Typography>
              {change.status ? <StatusChip status={change.status} /> : null}
              <Typography color="text.secondary">{labelOf(change.operation)}</Typography>
            </Stack>
            <Typography color="text.secondary">
              {textOr(change.requestedByName, 'Requester not supplied')} · {formatWhen(change.requestedAt)} · {change.sensitive ? 'Value hidden' : textOr(change.proposedValue)}
            </Typography>
            {change.status === 'PENDING' ? (
              <Button type="button" sx={{ alignSelf: 'flex-start' }} onClick={() => setSelectedChange(change.id)}>
                Review change
              </Button>
            ) : null}
          </Stack>
        ))}
        {selected && selected.status === 'PENDING' ? (
          ownRequest ? (
            <Alert severity="info">A different administrator must approve this change.</Alert>
          ) : (
            <Stack
              component="form"
              spacing={2}
              onSubmit={(event) => {
                void reasonForm.handleSubmit(async (values) => {
                  setError(null)
                  setNotice(null)
                  const decision = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'reject' ? 'reject' : 'approve'
                  try {
                    await decideChange(selected.id, decision, values.reason.trim())
                    reasonForm.reset()
                    setSelectedChange(null)
                    setNotice(decision === 'approve' ? 'The change was approved.' : 'The change was rejected.')
                    refresh()
                  } catch (decideError) {
                    if (!applyApiFieldErrors(decideError, reasonForm.setError)) {
                      setError(formErrorMessage(decideError, 'The change could not be decided'))
                    }
                  }
                })(event)
              }}
            >
              <TextField label="Decision reason" {...reasonForm.register('reason')} error={Boolean(reasonForm.formState.errors.reason)} helperText={reasonForm.formState.errors.reason?.message} />
              <Stack direction="row" spacing={1}>
                <Button type="submit" value="approve" variant="contained">Approve change</Button>
                <Button type="submit" value="reject" color="inherit">Reject change</Button>
              </Stack>
            </Stack>
          )
        ) : null}
        <Typography variant="h3" component="h2">Feature flags</Typography>
        {(flags.data ?? []).map((flag) => (
          <Stack key={flag.id} direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between' }}>
            <Typography>
              {flag.key} · {flag.enabled ? 'Enabled' : 'Disabled'} · {flag.sensitive ? 'Sensitive' : 'Standard'}
            </Typography>
            {flag.sensitive ? null : (
              <Button
                type="button"
                color="inherit"
                onClick={() => {
                  void (async () => {
                    setError(null)
                    try {
                      await removeFlag(flag.id)
                      setNotice('The feature flag was removed.')
                      refresh()
                    } catch (removeError) {
                      setError(formErrorMessage(removeError, 'The feature flag could not be removed'))
                    }
                  })()
                }}
              >
                Remove flag
              </Button>
            )}
          </Stack>
        ))}
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            void flagForm.handleSubmit(async (values) => {
              setError(null)
              setNotice(null)
              try {
                const result = await saveFlag(values)
                flagForm.reset()
                setNotice(outcomeMessage(result.pending))
                refresh()
              } catch (saveError) {
                if (!applyApiFieldErrors(saveError, flagForm.setError)) {
                  setError(formErrorMessage(saveError, 'The feature flag could not be saved'))
                }
              }
            })(event)
          }}
        >
          <TextField label="Flag key" {...flagForm.register('flagKey')} error={Boolean(flagForm.formState.errors.flagKey)} helperText={flagForm.formState.errors.flagKey?.message} />
          <TextField label="Description" {...flagForm.register('description')} />
          <Controller name="enabled" control={flagForm.control} render={({ field }) => (
            <FormControlLabel control={<Switch checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />} label="Enabled" />
          )} />
          <Controller name="sensitive" control={flagForm.control} render={({ field }) => (
            <FormControlLabel control={<Switch checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />} label="Sensitive, needs a second administrator" />
          )} />
          <Button type="submit" variant="outlined" sx={{ alignSelf: 'flex-start' }}>Save flag</Button>
        </Stack>
      </Stack>
    </>
  )
}
