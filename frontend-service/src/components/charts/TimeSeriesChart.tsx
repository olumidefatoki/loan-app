import { Box } from '@mui/material'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '../feedback/EmptyState'

export type SeriesPoint = {
  label: string
  value: number
}

type TimeSeriesChartProps = {
  points: SeriesPoint[]
  label: string
}

/**
 * Plots counts or rates supplied by the caller.
 * Monetary balances stay in CurrencyDisplay and are not drawn here.
 */
export function TimeSeriesChart({ points, label }: TimeSeriesChartProps) {
  if (points.length === 0) {
    return <EmptyState title="No chart data" description="A series will appear when the report API returns one." />
  }
  return (
    <Box sx={{ width: '100%', height: 280 }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 12 }} />
          <YAxis tick={{ fill: '#475569', fontSize: 12 }} allowDecimals={false} />
          <Tooltip />
          <Line type="monotone" dataKey="value" name={label} stroke="#0F766E" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  )
}
