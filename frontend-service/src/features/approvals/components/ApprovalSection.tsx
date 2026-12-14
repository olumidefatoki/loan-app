import { Stack } from '@mui/material'
import type { ReactNode } from 'react'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { textOr } from '../display'
import { useApprovalWorkspace } from '../hooks/approval-context'

type ApprovalSectionProps = {
  title: string
  description?: string
  children: ReactNode
}

export function ApprovalSection({ title, description, children }: ApprovalSectionProps) {
  const { approval } = useApprovalWorkspace()
  useDocumentTitle(title)
  const reference = textOr(approval.reference, 'Approval')
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: 'Approvals', to: '/staff/approvals' },
          { label: reference, to: `/staff/approvals/${approval.id}` },
          { label: title },
        ]}
      />
      <Stack spacing={2}>{children}</Stack>
    </>
  )
}
