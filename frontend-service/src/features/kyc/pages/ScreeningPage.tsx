import { Stack, Typography } from '@mui/material'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { FactsList } from '../../customers/components/FactsList'
import { useCustomerBundle } from '../../customers/hooks/useCustomerBundle'
import { formatWhen, labelOf, textOr } from '../../customers/labels'

export function ScreeningPage() {
  useDocumentTitle('PEP and sanctions screening')
  const bundle = useCustomerBundle({ screening: true })
  if (bundle.screeningQuery.isLoading) {
    return <LoadingState label="Loading screening results" />
  }
  if (bundle.screeningQuery.isError) {
    return (
      <ErrorState
        title="Screening could not be loaded"
        message={formErrorMessage(bundle.screeningQuery.error, 'Try again in a moment.')}
        onRetry={() => void bundle.screeningQuery.refetch()}
      />
    )
  }
  const screening = bundle.screeningQuery.data
  const results = screening?.results ?? []
  return (
    <Stack spacing={2}>
      <Typography variant="h3" component="h2">PEP and sanctions screening</Typography>
      <FactsList
        group="screening-summary"
        facts={[
          { label: 'Risk classification', value: labelOf(screening?.riskClassification) },
          { label: 'Risk score', value: textOr(screening?.riskScore) },
        ]}
      />
      {results.length === 0 ? (
        <EmptyState title="No screening results" description="Sanctions, PEP, and AML results are stored when KYC runs." />
      ) : (
        results.map((result) => (
          <Stack key={result.id} spacing={1}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography sx={{ fontWeight: 600 }}>{labelOf(result.screeningType)}</Typography>
              <StatusChip status={result.outcome} />
            </Stack>
            <FactsList
              group={result.id}
              facts={[
                { label: 'Provider', value: textOr(result.provider) },
                { label: 'Detail', value: textOr(result.detail) },
                { label: 'Screened', value: formatWhen(result.screenedAt) },
              ]}
            />
          </Stack>
        ))
      )}
    </Stack>
  )
}
