import { Stack } from '@mui/material'
import type { ReactNode } from 'react'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { collectionsHome, restructuringPath } from '../access'
import { textOr } from '../display'
import { useRestructuringWorkspace } from '../hooks/restructuring-context'

type RestructuringSectionProps = {
  title: string
  description?: string
  children: ReactNode
}

export function RestructuringSection({ title, description, children }: RestructuringSectionProps) {
  const { loanId, account } = useRestructuringWorkspace()
  useDocumentTitle(title)
  const reference = textOr(account?.reference, 'Loan account')
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: 'Collections', to: collectionsHome() },
          { label: 'Restructuring', to: restructuringPath() },
          { label: reference, to: restructuringPath(loanId) },
          { label: title },
        ]}
        actions={account?.status ? <StatusChip status={account.status} /> : undefined}
      />
      <Stack spacing={2}>{children}</Stack>
    </>
  )
}
