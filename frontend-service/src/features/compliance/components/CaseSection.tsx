import { Stack } from '@mui/material'
import type { ReactNode } from 'react'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { casePath, complianceHome } from '../access'
import { textOr } from '../display'
import { useComplianceCase } from '../hooks/case-context'

type CaseSectionProps = {
  title: string
  description?: string
  children: ReactNode
}

export function CaseSection({ title, description, children }: CaseSectionProps) {
  const { detail, caseId } = useComplianceCase()
  useDocumentTitle(title)
  const reference = textOr(detail.complianceCase.reference, 'Compliance case')
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: 'Compliance', to: complianceHome() },
          { label: reference, to: casePath(caseId) },
          { label: title },
        ]}
        actions={detail.complianceCase.status ? <StatusChip status={detail.complianceCase.status} /> : undefined}
      />
      <Stack spacing={2}>{children}</Stack>
    </>
  )
}
