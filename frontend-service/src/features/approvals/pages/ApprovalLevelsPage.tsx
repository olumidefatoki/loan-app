import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { MatrixEditor } from '../components/MatrixEditor'
import { useMatrixWorkspace } from '../hooks/matrix-context'
import { matrixToForm, toMatrixRequest } from '../payload'
import { textOr } from '../display'
import { updateApprovalMatrix } from '../services/approvalApi'

export function ApprovalLevelsPage() {
  useDocumentTitle('Approval levels')
  const { matrix, refresh } = useMatrixWorkspace()

  return (
    <>
      <PageHeader
        title="Approval levels"
        description="Saving updates the draft. An active matrix keeps its published version until the new draft is activated."
        breadcrumbs={[
          { label: 'Approvals', to: '/staff/approvals' },
          { label: 'Approval matrix', to: '/staff/approvals/matrices' },
          { label: textOr(matrix.code, 'Matrix'), to: `/staff/approvals/matrices/${matrix.id}` },
          { label: 'Levels' },
        ]}
      />
      <MatrixEditor
        key={matrix.updatedAt ?? matrix.id}
        initialValues={matrixToForm(matrix)}
        codeLocked
        submitLabel="Save levels"
        onSave={async (values) => {
          await updateApprovalMatrix(matrix.id, toMatrixRequest(values))
          refresh()
        }}
      />
    </>
  )
}
