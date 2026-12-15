import { Stack } from '@mui/material'
import type { ReactNode } from 'react'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { loanPath, loansHome } from '../access'
import { textOr } from '../display'
import { useLoanWorkspace } from '../hooks/loan-context'

type ServicingSectionProps = {
  title: string
  description?: string
  children: ReactNode
}

export function ServicingSection({ title, description, children }: ServicingSectionProps) {
  const { account, portal } = useLoanWorkspace()
  useDocumentTitle(title)
  const reference = textOr(account.reference, 'Loan account')
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: 'Loan servicing', to: loansHome(portal) },
          { label: reference, to: loanPath(portal, account.id) },
          { label: title },
        ]}
        actions={account.status ? <StatusChip status={account.status} /> : undefined}
      />
      <Stack spacing={2}>{children}</Stack>
    </>
  )
}
