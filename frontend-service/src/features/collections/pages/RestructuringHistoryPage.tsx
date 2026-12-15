import { Stack, Typography } from '@mui/material'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { FactList } from '../components/FactList'
import { QueryState } from '../components/QueryState'
import { RestructuringSection } from '../components/RestructuringSection'
import { restructuringFigures } from '../display'
import { useRestructuringWorkspace } from '../hooks/restructuring-context'
import { labelOf } from '../labels'

export function RestructuringHistoryPage() {
  const { account, history, historyLoading, historyError, refresh } = useRestructuringWorkspace()
  const currency = account?.currencyCode ?? null

  return (
    <RestructuringSection
      title="Restructuring history"
      description="Every request is kept, including the balances before and after a decision and the schedule versions that were preserved. This screen does not change a request or a posted repayment."
    >
      <QueryState
        isLoading={historyLoading}
        error={historyError}
        onRetry={refresh}
        loadingLabel="Loading restructuring history"
        title="Restructuring history could not be loaded"
      >
        {history.length === 0 ? <Typography>No restructuring requests were returned.</Typography> : null}
        {history.map((item, index) => (
          <Stack key={item.id ?? `history-${index}`} spacing={1.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="h3" component="h2">
                {labelOf(item.type)}
              </Typography>
              {item.status ? <StatusChip status={item.status} /> : null}
            </Stack>
            <FactList group={`history-${item.id ?? index}`} figures={restructuringFigures(item, currency)} />
          </Stack>
        ))}
      </QueryState>
    </RestructuringSection>
  )
}
