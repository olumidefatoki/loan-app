import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { MatrixEditor } from '../components/MatrixEditor'
import { toMatrixRequest } from '../payload'
import { emptyMatrixForm } from '../schemas'
import { createApprovalMatrix } from '../services/approvalApi'

export function MatrixCreatePage() {
  useDocumentTitle('Create approval matrix')
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return (
    <>
      <PageHeader
        title="Create approval matrix"
        description="This stores a draft. Approvals use it only after the draft is activated."
        breadcrumbs={[
          { label: 'Approvals', to: '/staff/approvals' },
          { label: 'Approval matrix', to: '/staff/approvals/matrices' },
          { label: 'Create' },
        ]}
      />
      <MatrixEditor
        initialValues={emptyMatrixForm()}
        submitLabel="Create draft"
        onSave={async (values) => {
          const created = await createApprovalMatrix(toMatrixRequest(values))
          void queryClient.invalidateQueries({ queryKey: ['approval-matrices'] })
          await navigate(`/staff/approvals/matrices/${created.id}`)
        }}
      />
    </>
  )
}
