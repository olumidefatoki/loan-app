import { Stack } from '@mui/material'
import type { ReactNode } from 'react'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { textOr } from '../display'
import { useAssessmentWorkspace } from '../hooks/assessment-context'

type AssessmentSectionProps = {
  title: string
  description?: string
  children: ReactNode
}

export function AssessmentSection({ title, description, children }: AssessmentSectionProps) {
  const { assessment } = useAssessmentWorkspace()
  useDocumentTitle(title)
  const reference = textOr(assessment.reference, 'Assessment')
  const base = assessment.id ? `/staff/credit/assessments/${assessment.id}` : '/staff/credit'
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: 'Credit', to: '/staff/credit' },
          { label: reference, to: base },
          { label: title },
        ]}
      />
      <Stack spacing={2}>{children}</Stack>
    </>
  )
}
