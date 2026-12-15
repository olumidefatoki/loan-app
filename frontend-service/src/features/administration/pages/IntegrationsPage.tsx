import { Alert, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { useAuth } from '../../authentication/hooks/useAuth'
import { administrationHome, canConfigureSystem, canViewIntegrations } from '../access'
import { FactList } from '../components/FactList'
import { AccessNotice } from '../components/RequireAdministrationAccess'
import { countText, labelOf } from '../labels'
import { visibleConfigValue } from '../privacy'
import { getIntegrationHealth, listConfigurations } from '../services/adminApi'

export function IntegrationsPage() {
  useDocumentTitle('Integration status')
  const { user } = useAuth()
  const view = canViewIntegrations(user?.permissions)
  const configure = canConfigureSystem(user?.permissions)
  const health = useQuery({ queryKey: ['integration-health'], queryFn: getIntegrationHealth, enabled: view })
  const configurations = useQuery({
    queryKey: ['system-configurations', 'integrations'],
    queryFn: () => listConfigurations(0, 50),
    enabled: configure,
  })
  const integrationRows = (configurations.data?.items ?? []).filter((row) => {
    const key = row.key.toLowerCase()
    return key.startsWith('integration.') || key.startsWith('notifications.provider.')
  })

  if (!view && !configure) {
    return <AccessNotice message="Integration status needs integration view or system configuration." />
  }

  return (
    <>
      <PageHeader
        title="Integration status"
        description="Core banking health reports the provider, circuit, and local backlog. Credentials and secrets are not loaded into the browser."
        breadcrumbs={[{ label: 'Administration', to: administrationHome() }, { label: 'Integrations' }]}
      />
      <Stack spacing={2}>
        <Alert severity="info">Integration credentials stay in the server environment. This screen does not ask for or display them.</Alert>
        {view ? (
          health.isError ? (
            <Alert severity="error">{formErrorMessage(health.error, 'Integration status could not be loaded')}</Alert>
          ) : health.data ? (
            <FactList
              group="integration-health"
              figures={[
                { label: 'Provider', value: health.data.provider ?? 'Not supplied' },
                { label: 'Status', value: labelOf(health.data.status) },
                { label: 'Circuit', value: labelOf(health.data.circuit) },
                { label: 'Remote calls enabled', value: health.data.remoteCallsEnabled == null ? 'Not supplied' : health.data.remoteCallsEnabled ? 'Yes' : 'No' },
                { label: 'Pending', value: countText(health.data.pending) },
                { label: 'Unknown', value: countText(health.data.unknown) },
                { label: 'Reconciliation required', value: countText(health.data.reconciliationRequired) },
                { label: 'Dead letters', value: countText(health.data.deadLetters) },
              ]}
            />
          ) : null
        ) : (
          <Typography>Integration health needs the integration view permission.</Typography>
        )}
        {configure ? (
          <Stack spacing={1}>
            <Typography variant="h3" component="h2">Integration settings</Typography>
            {integrationRows.length === 0 ? <Typography>No integration settings were returned. Values for those keys stay hidden.</Typography> : null}
            {integrationRows.map((row) => (
              <Typography key={row.id}>
                {row.key} · {visibleConfigValue(row)}
              </Typography>
            ))}
          </Stack>
        ) : null}
      </Stack>
    </>
  )
}
