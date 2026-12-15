import { Stack } from '@mui/material'
import type { ReactNode } from 'react'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { casePath, collectionsHome } from '../access'
import { textOr } from '../display'
import { useCaseWorkspace } from '../hooks/case-context'

type CaseSectionProps = {
  title: string
  description?: string
  children: ReactNode
  actions?: ReactNode
}

export function CaseSection({ title, description, children, actions }: CaseSectionProps) {
  const { detail, caseId } = useCaseWorkspace()
  useDocumentTitle(title)
  const reference = textOr(detail.collectionCase.reference, 'Collection case')
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: 'Collections', to: collectionsHome() },
          { label: reference, to: casePath(caseId) },
          { label: title },
        ]}
        actions={
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            {detail.collectionCase.status ? <StatusChip status={detail.collectionCase.status} /> : null}
            {actions}
          </Stack>
        }
      />
      <Stack spacing={2}>{children}</Stack>
    </>
  )
}
