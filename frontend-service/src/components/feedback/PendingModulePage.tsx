import { PageHeader } from '../navigation/PageHeader'
import { EmptyState } from './EmptyState'

type PendingModulePageProps = {
  title: string
  description?: string
}

export function PendingModulePage({ title, description }: PendingModulePageProps) {
  return (
    <>
      <PageHeader
        title={title}
        description="This area will use the live lending API. Sample balances and applications are not shown."
      />
      <EmptyState
        title="This module is not connected yet"
        description={
          description ??
          'No banking data is shown here. The screen will call the bank API when this part of the platform is built.'
        }
      />
    </>
  )
}
