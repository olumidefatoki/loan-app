import { Alert, Button, FormControlLabel, Stack, Switch, TextField, Typography } from '@mui/material'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { applyApiFieldErrors, formErrorMessage } from '../../../utils/forms'
import { formatDate, textOr } from '../../loan-servicing/display'
import { useAuth } from '../../authentication/hooks/useAuth'
import { administrationHome, canConfigureSystem } from '../access'
import { AccessNotice } from '../components/RequireAdministrationAccess'
import { calendarSchema, holidaySchema, type CalendarValues, type HolidayValues } from '../schemas'
import { addHoliday, getCalendar, listCalendars, removeCalendar, removeHoliday, saveCalendar } from '../services/adminApi'

const EMPTY_CALENDAR: CalendarValues = {
  code: '',
  name: '',
  timezone: 'Africa/Lagos',
  weekendDays: 'SATURDAY,SUNDAY',
  active: true,
}

export function ReferenceDataPage() {
  useDocumentTitle('Reference data')
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const allowed = canConfigureSystem(user?.permissions)
  const calendars = useQuery({ queryKey: ['business-calendars'], queryFn: listCalendars, enabled: allowed })
  const detail = useQuery({
    queryKey: ['business-calendar', selectedId],
    queryFn: () => getCalendar(selectedId ?? ''),
    enabled: allowed && selectedId != null,
  })
  const calendarForm = useForm<CalendarValues>({ resolver: zodResolver(calendarSchema), defaultValues: EMPTY_CALENDAR })
  const holidayForm = useForm<HolidayValues>({ resolver: zodResolver(holidaySchema), defaultValues: { holidayDate: '', name: '' } })

  if (!allowed) {
    return <AccessNotice message="Reference data needs the system configuration permission." />
  }

  return (
    <>
      <PageHeader
        title="Reference data"
        description="Business calendars and public holidays are the reference data the administration service stores. Other catalogues are not a separate reference-data service."
        breadcrumbs={[{ label: 'Administration', to: administrationHome() }, { label: 'Reference data' }]}
      />
      <Stack spacing={2}>
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        {error ? <Alert severity="error">{error}</Alert> : null}
        {(calendars.data ?? []).map((calendar) => (
          <Stack key={calendar.id} direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between' }}>
            <Typography sx={{ fontWeight: 600 }}>
              {textOr(calendar.name)} · {textOr(calendar.code)} · {calendar.active ? 'Active' : 'Inactive'}
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button type="button" onClick={() => setSelectedId(calendar.id)}>Holidays</Button>
              <Button
                type="button"
                color="inherit"
                onClick={() => {
                  void (async () => {
                    try {
                      await removeCalendar(calendar.id)
                      if (selectedId === calendar.id) {
                        setSelectedId(null)
                      }
                      setNotice('The calendar was removed.')
                      void queryClient.invalidateQueries({ queryKey: ['business-calendars'] })
                    } catch (removeError) {
                      setError(formErrorMessage(removeError, 'The calendar could not be removed'))
                    }
                  })()
                }}
              >
                Remove calendar
              </Button>
            </Stack>
          </Stack>
        ))}
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            void calendarForm.handleSubmit(async (values) => {
              setError(null)
              try {
                await saveCalendar(values)
                calendarForm.reset(EMPTY_CALENDAR)
                setNotice('The calendar was created.')
                void queryClient.invalidateQueries({ queryKey: ['business-calendars'] })
              } catch (saveError) {
                if (!applyApiFieldErrors(saveError, calendarForm.setError)) {
                  setError(formErrorMessage(saveError, 'The calendar could not be saved'))
                }
              }
            })(event)
          }}
        >
          <Typography variant="h3" component="h2">Add a calendar</Typography>
          <TextField label="Code" {...calendarForm.register('code')} error={Boolean(calendarForm.formState.errors.code)} helperText={calendarForm.formState.errors.code?.message} />
          <TextField label="Name" {...calendarForm.register('name')} error={Boolean(calendarForm.formState.errors.name)} helperText={calendarForm.formState.errors.name?.message} />
          <TextField label="Timezone" {...calendarForm.register('timezone')} />
          <TextField label="Weekend days" {...calendarForm.register('weekendDays')} />
          <Controller name="active" control={calendarForm.control} render={({ field }) => (
            <FormControlLabel control={<Switch checked={field.value} onChange={(_event, checked) => field.onChange(checked)} />} label="Active" />
          )} />
          <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start' }}>Create calendar</Button>
        </Stack>
        {selectedId ? (
          <Stack spacing={1.5}>
            <Typography variant="h3" component="h2">Holidays</Typography>
            {(detail.data?.holidays ?? []).map((holiday) => (
              <Stack key={holiday.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography>{formatDate(holiday.holidayDate)} · {textOr(holiday.name)}</Typography>
                <Button
                  type="button"
                  color="inherit"
                  onClick={() => {
                    void (async () => {
                      try {
                        await removeHoliday(selectedId, holiday.id)
                        setNotice('The holiday was removed.')
                        void queryClient.invalidateQueries({ queryKey: ['business-calendar', selectedId] })
                      } catch (removeError) {
                        setError(formErrorMessage(removeError, 'The holiday could not be removed'))
                      }
                    })()
                  }}
                >
                  Remove holiday
                </Button>
              </Stack>
            ))}
            <Stack
              component="form"
              spacing={2}
              onSubmit={(event) => {
                void holidayForm.handleSubmit(async (values) => {
                  setError(null)
                  try {
                    await addHoliday(selectedId, values.holidayDate, values.name.trim())
                    holidayForm.reset({ holidayDate: '', name: '' })
                    setNotice('The holiday was added.')
                    void queryClient.invalidateQueries({ queryKey: ['business-calendar', selectedId] })
                  } catch (saveError) {
                    if (!applyApiFieldErrors(saveError, holidayForm.setError)) {
                      setError(formErrorMessage(saveError, 'The holiday could not be added'))
                    }
                  }
                })(event)
              }}
            >
              <TextField label="Holiday date" type="date" {...holidayForm.register('holidayDate')} error={Boolean(holidayForm.formState.errors.holidayDate)} helperText={holidayForm.formState.errors.holidayDate?.message} slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="Holiday name" {...holidayForm.register('name')} error={Boolean(holidayForm.formState.errors.name)} helperText={holidayForm.formState.errors.name?.message} />
              <Button type="submit" variant="outlined" sx={{ alignSelf: 'flex-start' }}>Add holiday</Button>
            </Stack>
          </Stack>
        ) : null}
      </Stack>
    </>
  )
}
