import { Alert } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { formErrorMessage } from '../../../utils/forms'
import { useAuth } from '../../authentication/hooks/useAuth'
import { administrationHome, canViewOperations } from '../access'
import { FactList } from '../components/FactList'
import { AccessNotice } from '../components/RequireAdministrationAccess'
import { countText } from '../labels'
import { getOperationalHealth } from '../services/adminApi'

export function ActivityMonitorPage() {
  useDocumentTitle('System activity')
  const { user } = useAuth()
  const allowed = canViewOperations(user?.permissions)
  const health = useQuery({ queryKey: ['operational-health'], queryFn: getOperationalHealth, enabled: allowed })
  if (!allowed) {
    return <AccessNotice message="System activity needs operations view or system configuration." />
  }
  const figures = health.data
  return (
    <>
      <PageHeader
        title="System activity"
        description="These figures are the operational health counts returned by the platform. This screen does not add them up."
        breadcrumbs={[{ label: 'Administration', to: administrationHome() }, { label: 'System activity' }]}
      />
      {health.isError ? <Alert severity="error">{formErrorMessage(health.error, 'System activity could not be loaded')}</Alert> : null}
      {figures ? (
        <FactList
          group="system-activity"
          figures={[
            { label: 'Database', value: figures.database ? 'Ready' : 'Not ready' },
            { label: 'Pending notifications', value: countText(figures.pendingNotifications) },
            { label: 'Dead notifications', value: countText(figures.deadNotifications) },
            { label: 'Open compliance cases', value: countText(figures.openComplianceCases) },
            { label: 'Breached complaints', value: countText(figures.breachedComplaints) },
            { label: 'Pending approvals', value: countText(figures.pendingApprovals) },
          ]}
        />
      ) : null}
    </>
  )
}
