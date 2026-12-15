import { ActivityForm } from '../components/ActivityForm'
import { ActivityList } from '../components/ActivityList'
import { CaseSection } from '../components/CaseSection'
import { useCaseWorkspace } from '../hooks/case-context'
import { CONTACT_ACTIVITY_TYPES } from '../types'

export function ContactHistoryPage() {
  const { detail, caseId, canManage, closed, refresh } = useCaseWorkspace()
  const contacts = detail.activities.filter((activity) =>
    CONTACT_ACTIVITY_TYPES.includes(activity.activityType as (typeof CONTACT_ACTIVITY_TYPES)[number]),
  )
  const blocked = !canManage
    ? 'Your role can read the contact history. Recording a contact needs collection management.'
    : closed
      ? 'This case is closed. The bank rejects another contact on it.'
      : null

  return (
    <CaseSection
      title="Contact history"
      description="Each contact is an activity the bank stored for this case. The summary must not contain an identity number."
    >
      <ActivityList activities={contacts} empty="No customer contacts were returned." />
      <ActivityForm
        caseId={caseId}
        types={CONTACT_ACTIVITY_TYPES}
        disabled={blocked != null}
        disabledMessage={blocked ?? ''}
        onRecorded={refresh}
      />
    </CaseSection>
  )
}
