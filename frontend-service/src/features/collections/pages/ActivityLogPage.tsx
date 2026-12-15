import { ActivityForm } from '../components/ActivityForm'
import { ActivityList } from '../components/ActivityList'
import { CaseSection } from '../components/CaseSection'
import { useCaseWorkspace } from '../hooks/case-context'
import { ACTIVITY_TYPES } from '../types'

export function ActivityLogPage() {
  const { detail, caseId, canManage, closed, refresh } = useCaseWorkspace()
  const blocked = !canManage
    ? 'Your role can read the activity log. Adding a note or follow-up needs collection management.'
    : closed
      ? 'This case is closed. The bank rejects another activity on it.'
      : null

  return (
    <CaseSection
      title="Collection activity"
      description="Notes, calls, visits, and follow-ups are stored as activities. Promises, escalations, and closure stay on their own actions so those records remain separate."
    >
      <ActivityList activities={detail.activities} empty="No collection activities were returned." />
      <ActivityForm
        caseId={caseId}
        types={ACTIVITY_TYPES}
        disabled={blocked != null}
        disabledMessage={blocked ?? ''}
        onRecorded={refresh}
      />
    </CaseSection>
  )
}
