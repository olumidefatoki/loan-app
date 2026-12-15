import { Alert, Typography } from '@mui/material'
import { CaseSection } from '../components/CaseSection'
import { FactList } from '../components/FactList'
import { caseFigures, countText } from '../display'
import { useComplianceCase } from '../hooks/case-context'
import { hasInvestigationNote, resolutionBlock } from '../rules'

export function ComplianceReviewPage() {
  const workspace = useComplianceCase()
  const notes = workspace.detail.activities.filter((item) => item.activityType === 'NOTE')
  const block = resolutionBlock({
    status: workspace.detail.complianceCase.status,
    caseType: workspace.detail.complianceCase.caseType,
    openedBy: workspace.detail.complianceCase.openedBy ?? null,
    actorId: workspace.actorId,
    activities: workspace.detail.activities,
    canDecide: workspace.canDecide,
  })

  return (
    <CaseSection
      title="Compliance review"
      description="Review uses the case and the investigation notes already stored. A decision is recorded on Case resolution by an officer allowed to decide."
    >
      <FactList group="compliance-review" figures={caseFigures(workspace.detail.complianceCase)} />
      <FactList
        group="compliance-review-notes"
        figures={[{ label: 'Investigation notes', value: countText(notes.length) }]}
      />
      {hasInvestigationNote(workspace.detail.activities) ? null : (
        <Typography>An investigation note has not been recorded yet.</Typography>
      )}
      {block ? <Alert severity="info">{block}</Alert> : <Alert severity="success">This case can be decided from Case resolution.</Alert>}
    </CaseSection>
  )
}
