import { Box } from '@mui/material'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '../../../components/feedback/EmptyState'
import type { ChartPoint } from '../charts'

type ReportChartProps = {
  title: string
  points: ChartPoint[]
  emptyDescription: string
  decimals?: boolean
}

export function ReportChart({ title, points, emptyDescription, decimals = false }: ReportChartProps) {
  if (points.length === 0) {
    return <EmptyState title={title} description={emptyDescription} />
  }
  return (
    <Box sx={{ width: '100%', height: 280 }} role="img" aria-label={title}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 12 }} interval={0} />
          <YAxis tick={{ fill: '#475569', fontSize: 12 }} allowDecimals={decimals} />
          <Tooltip />
          <Bar dataKey="value" name={title} fill="#0F766E" />
        </BarChart>
      </ResponsiveContainer>
    </Box>
  )
}
