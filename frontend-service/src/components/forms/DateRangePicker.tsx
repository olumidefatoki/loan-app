import { Stack } from '@mui/material'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs, { type Dayjs } from 'dayjs'

export type DateRange = {
  from: string | null
  to: string | null
}

type DateRangePickerProps = {
  value: DateRange
  onChange: (value: DateRange) => void
  fromLabel?: string
  toLabel?: string
}

function toDayjs(value: string | null): Dayjs | null {
  if (!value) {
    return null
  }
  const parsed = dayjs(value)
  return parsed.isValid() ? parsed : null
}

function toIsoDate(value: Dayjs | null): string | null {
  if (!value || !value.isValid()) {
    return null
  }
  return value.format('YYYY-MM-DD')
}

export function DateRangePicker({
  value,
  onChange,
  fromLabel = 'From',
  toLabel = 'To',
}: DateRangePickerProps) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
      <DatePicker
        label={fromLabel}
        value={toDayjs(value.from)}
        maxDate={toDayjs(value.to) ?? undefined}
        onChange={(next) => onChange({ ...value, from: toIsoDate(next) })}
      />
      <DatePicker
        label={toLabel}
        value={toDayjs(value.to)}
        minDate={toDayjs(value.from) ?? undefined}
        onChange={(next) => onChange({ ...value, to: toIsoDate(next) })}
      />
    </Stack>
  )
}
