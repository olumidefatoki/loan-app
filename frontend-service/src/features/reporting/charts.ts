import { asDecimal } from '../loan-servicing/decimals'
import type { ApplicationCounts, DecimalValue, GroupRow } from './types'

export type ChartPoint = {
  label: string
  value: number
}

/** Plots a count only when the API supplied a safe integer. Missing counts are omitted, not treated as zero. */
export function countPoint(label: string, value: number | null | undefined): ChartPoint | null {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    return null
  }
  return { label, value }
}

/** Plots a ratio string for the chart axis. The fact list keeps the original text. */
export function ratioPoint(label: string, value: DecimalValue | undefined): ChartPoint | null {
  const text = asDecimal(value)
  if (!text || !/^-?\d+(\.\d+)?$/.test(text)) {
    return null
  }
  const parsed = Number(text)
  if (!Number.isFinite(parsed)) {
    return null
  }
  return { label, value: parsed }
}

export function funnelPoints(applications: ApplicationCounts | null | undefined): ChartPoint[] {
  if (!applications) {
    return []
  }
  return [
    countPoint('Total', applications.total),
    countPoint('Pending', applications.pending),
    countPoint('Awaiting approval', applications.awaitingApproval),
    countPoint('Approved', applications.approved),
    countPoint('Rejected', applications.rejected),
    countPoint('Disbursed', applications.disbursed),
    countPoint('Withdrawn', applications.withdrawn),
    countPoint('Cancelled', applications.cancelled),
    countPoint('Expired', applications.expired),
  ].flatMap((point) => (point ? [point] : []))
}

export function groupCountPoints(rows: readonly GroupRow[] | null | undefined): ChartPoint[] {
  if (!rows || rows.length === 0) {
    return []
  }
  const points = rows.flatMap((row) => {
    const point = countPoint(groupLabel(row), row.loanCount)
    return point ? [point] : []
  })
  return uniqueLabels(points)
}

export function parPoints(report: {
  par30?: DecimalValue
  par60?: DecimalValue
  par90?: DecimalValue
} | null | undefined): ChartPoint[] {
  if (!report) {
    return []
  }
  return [ratioPoint('PAR 30', report.par30), ratioPoint('PAR 60', report.par60), ratioPoint('PAR 90', report.par90)].flatMap(
    (point) => (point ? [point] : []),
  )
}

export function bucketPoints(report: {
  bucketCurrent?: number | null
  bucket1To30?: number | null
  bucket31To60?: number | null
  bucket61To90?: number | null
  bucketAbove90?: number | null
} | null | undefined): ChartPoint[] {
  if (!report) {
    return []
  }
  return [
    countPoint('Current', report.bucketCurrent),
    countPoint('1 to 30', report.bucket1To30),
    countPoint('31 to 60', report.bucket31To60),
    countPoint('61 to 90', report.bucket61To90),
    countPoint('Above 90', report.bucketAbove90),
  ].flatMap((point) => (point ? [point] : []))
}

function groupLabel(row: GroupRow): string {
  const name = row.name?.trim()
  const code = row.code?.trim()
  if (name && code && name !== code) {
    return `${name} (${code})`
  }
  return name || code || 'Unassigned'
}

function uniqueLabels(points: ChartPoint[]): ChartPoint[] {
  const seen = new Map<string, number>()
  return points.map((point) => {
    const count = seen.get(point.label) ?? 0
    seen.set(point.label, count + 1)
    if (count === 0) {
      return point
    }
    return { ...point, label: `${point.label} (${count + 1})` }
  })
}
